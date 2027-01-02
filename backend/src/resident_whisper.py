"""One local whisper.cpp worker per loaded model, with bounded lifecycle."""
import ctypes
import http.client
import queue
import threading
from urllib.parse import urlsplit
import json
import logging
import os
from pathlib import Path
import signal
import socket
import subprocess
import tempfile
import time
import urllib.error
import urllib.request
import uuid

from tinyasr_languages import LanguagePackRequired

logger = logging.getLogger(__name__)


def server_command(binary, model, port, use_gpu):
    command = ['/usr/bin/python3', str(Path(__file__).resolve()), str(binary)]
    if not use_gpu:
        command.append('--no-gpu')
    command.extend([
        '--model', str(model), '--host', '127.0.0.1', '--port', str(port),
        '--language', 'auto', '--beam-size', '5'])
    return command


def parakeet_command(interpreter, script, model, port):
    return ['/usr/bin/python3', str(Path(__file__).resolve()), str(interpreter), str(script),
            '--model', str(model), '--host', '127.0.0.1', '--port', str(port)]


def tinyasr_command(interpreter, script, cache, native_lib, vad, para, lid, detector, language, port):
    command = ['/usr/bin/python3', str(Path(__file__).resolve()), str(interpreter), str(script),
               '--cache', str(cache), '--lib', str(native_lib), '--vad', str(vad),
               '--para', str(para), '--detector', str(detector), '--language', str(language),
               '--host', '127.0.0.1', '--port', str(port)]
    if lid is not None:
        command.extend(['--lid', str(lid)])
    return command


class LivePreview:
    """Best-effort audio tee; only this background thread does network I/O."""

    def __init__(self, url, language, prepare, publish):
        self.url = urlsplit(url)
        self.language = language
        self.prepare = prepare
        self.publish = publish
        # Short PortAudio blocks can arrive hundreds of times per second.
        # Queue references (not audio copies) across transient decode stalls.
        self.audio = queue.Queue(maxsize=4096)
        self.finishing = threading.Event()
        self.final_text = None
        self.final_language = None
        self.stopped = threading.Event()
        self._publish_lock = threading.Lock()
        self._closed = False
        self.thread = threading.Thread(target=self._run, name="tinyasr-preview", daemon=True)

    def offer(self, audio):
        if not (self.stopped.is_set() or self.finishing.is_set()):
            try:
                self.audio.put_nowait(audio)
            except queue.Full:
                # The full capture remains available, but this stream lost audio.
                self.stopped.set()

    def finish(self):
        """After capture stops, drain the tee and return native final text or None."""
        if self.stopped.is_set() or self.thread.ident is None:
            return None
        self.finishing.set()
        self.thread.join(12)
        if self.thread.is_alive() or self.final_text is None:
            self.close()
            return None
        return self.final_text

    def close(self):
        self.stopped.set()
        with self._publish_lock:
            if self._closed:
                return
            self._closed = True
            self._publish("", "")

    def _publish(self, confirmed, partial):
        try:
            self.publish(confirmed, partial)
        except Exception:
            logger.debug("TinyASR preview overlay unavailable")

    def _run(self):
        connection = http.client.HTTPConnection(self.url.hostname, self.url.port, timeout=8)
        sent = 0
        try:
            while not self.stopped.is_set():
                body = self.prepare(self.audio, self.stopped, self.finishing)
                if self.stopped.is_set():
                    break
                if not body and self.finishing.is_set() and self.audio.empty():
                    if sent:
                        connection.request("POST", "/preview/finish", b"", {
                            "X-Language": self.language, "X-Audio-Bytes": str(sent),
                        })
                        response = connection.getresponse()
                        if response.status == 200:
                            result = json.loads(response.read())
                            text = result["text"]
                            if isinstance(text, str) and text.strip():
                                self.final_text = text
                                self.final_language = result.get("language")
                    return
                for offset in range(0, len(body), 64000):
                    if self.stopped.is_set():
                        return
                    chunk = body[offset:offset + 64000]
                    connection.request("POST", "/preview", chunk, {"X-Language": self.language})
                    # A fresh connection would start over and lose the prefix.
                    connection.auto_open = 0
                    response = connection.getresponse()
                    if response.status != 200:
                        logger.debug("TinyASR live chunk rejected: HTTP %s", response.status)
                        return
                    update = json.loads(response.read())
                    sent += len(chunk)
                    with self._publish_lock:
                        if not (self.stopped.is_set() or self.finishing.is_set()):
                            self._publish(update["confirmed"], update["partial"])
        except Exception:
            logger.debug("TinyASR preview unavailable", exc_info=True)
        finally:
            self.stopped.set()
            connection.close()
            with self._publish_lock:
                if not self._closed:
                    self._closed = True
                    self._publish("", "")


class ResidentWhisper:
    def __init__(self, binary, model, environment, use_gpu=True, timeout=60, command=None):
        self.process = None
        self.device = 'gpu' if use_gpu else 'cpu'
        self.directory = tempfile.TemporaryDirectory(prefix='decktation-resident-')
        self.log_path = Path(self.directory.name) / 'worker.log'
        self.log_file = self.log_path.open('wb')
        start = time.monotonic()
        try:
            with socket.socket() as sock:
                sock.bind(('127.0.0.1', 0))
                port = sock.getsockname()[1]
            self.url = f'http://127.0.0.1:{port}'
            self.http = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            self.process = subprocess.Popen(
                command(port) if command else server_command(binary, model, port, use_gpu),
                env={**environment, "DECKTATION_WHISPER_PARENT": str(os.getpid())}, stdin=subprocess.DEVNULL,
                stdout=self.log_file, stderr=subprocess.STDOUT, start_new_session=True)
            while time.monotonic() - start < timeout:
                if self.process.poll() is not None:
                    raise RuntimeError('Worker exited: ' + self._tail())
                try:
                    with self.http.open(self.url + '/health', timeout=.5) as response:
                        ready = json.loads(response.read()).get('status') == 'ok'
                    if ready:
                        evidence = self.log_path.read_text(errors='replace')
                        if use_gpu and 'using Vulkan0 backend' not in evidence:
                            raise RuntimeError('Worker did not confirm Vulkan0: ' + self._tail())
                        logger.info('Resident Whisper ready: device=%s pid=%s startup=%.3fs model=%s',
                                    self.device, self.process.pid, time.monotonic()-start, model)
                        if use_gpu:
                            logger.info('Resident Vulkan worker: %s', '\n'.join(
                                line for line in evidence.splitlines()
                                if 'ggml_vulkan:' in line or 'using Vulkan0 backend' in line))
                        return
                except (OSError, ValueError):
                    pass
                time.sleep(.1)
            raise TimeoutError(f'Resident {self.device} startup timed out: ' + self._tail())
        except Exception:
            self.close()
            raise

    def _tail(self):
        return self.log_path.read_text(errors='replace')[-2000:]

    def transcribe(self, wav_path, language, prompt, *, hotwords=None):
        return self.transcribe_detailed(wav_path, language, prompt, hotwords=hotwords)[0]

    def transcribe_detailed(self, wav_path, language, prompt, *, hotwords=None):
        """Return (text, language the worker used, pack to install), or raise.

        The language is only reported by engines that choose one themselves
        (TinyASR with Auto); for the others it is None. ``pack to install`` names
        a detected language whose pack is missing, so the host can fetch it for
        the next recording.
        """
        if self.process.poll() is not None:
            raise RuntimeError(f'Resident {self.device} worker died: ' + self._tail())
        # Send every mutable decoding option on every request, including empty
        # prompt, so a previous recording's language/context cannot leak.
        # The pinned server creates fresh request parameters with no_context
        # enabled by default. It does not parse a no_context form field, so send
        # the mutable values it does support, including an explicitly empty
        # prompt to prevent one recording's context from leaking into another.
        fields = {'language': language or 'auto', 'prompt': prompt or '',
                  'response_format': 'json', 'beam_size': '5',
                  # Dictation consumes text only, so skip word timing work.
                  'token_timestamps': 'false',
                  'translate': 'false'}
        if hotwords is not None:
            # TinyASR uses this separate field for its high-priority title bias.
            fields['hotwords'] = hotwords
        boundary = 'decktation-' + uuid.uuid4().hex
        body = bytearray()
        for key, value in fields.items():
            body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="{key}"\r\n\r\n{value}\r\n'.encode())
        body.extend(f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="audio.wav"\r\nContent-Type: audio/wav\r\n\r\n'.encode())
        body.extend(Path(wav_path).read_bytes())
        body.extend(f'\r\n--{boundary}--\r\n'.encode())
        request = urllib.request.Request(self.url + '/inference', data=bytes(body),
                    headers={'Content-Type': f'multipart/form-data; boundary={boundary}'})
        try:
            with self.http.open(request, timeout=90) as response:
                result = json.loads(response.read())
        except urllib.error.HTTPError as error:
            payload = {}
            try:
                payload = json.loads(error.read())
            except ValueError:
                payload = {}
            # The worker wants a language pack installed before it can answer.
            if error.code == 409 and payload.get('code') == 'pack-required' and payload.get('language'):
                raise LanguagePackRequired(payload['language']) from error
            raise RuntimeError(f'Resident {self.device} worker rejected the request: {error.code}') from error
        if not isinstance(result.get('text'), str):
            raise RuntimeError('Invalid resident transcript response')
        used = result.get('language')
        download = result.get('download')
        return (result['text'],
                used if isinstance(used, str) and used else None,
                download if isinstance(download, str) and download else None)

    def close(self):
        if self.process is not None:
            if self.process.poll() is None:
                self.process.terminate()
                try:
                    self.process.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    self.process.kill()
                    self.process.wait(timeout=1)
            self.process = None
        self.log_file.close()
        self.directory.cleanup()


if __name__ == '__main__':
    # This separate launcher avoids preexec_fn in Decky's threaded process.
    # Kernel kills the resident worker if its owning plugin exits or crashes.
    import sys
    parent = int(os.environ.pop("DECKTATION_WHISPER_PARENT"))
    if os.getppid() != parent:
        raise SystemExit(1)
    libc = ctypes.CDLL(None, use_errno=True)
    if libc.prctl(1, signal.SIGTERM, 0, 0, 0) != 0:
        raise OSError(ctypes.get_errno(), 'Could not set worker parent-death signal')
    if os.getppid() != parent:
        raise SystemExit(1)
    os.execvpe(sys.argv[1], sys.argv[1:], os.environ)
