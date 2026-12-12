# Local preview server for v2: like `python -m http.server`, plus Accept-Ranges
# so browsers can seek inside audio (the song starts at 2:19).
import http.server, functools, sys
class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Accept-Ranges', 'bytes')
        super().end_headers()
port = int(sys.argv[1]) if len(sys.argv) > 1 else 5179
root = sys.argv[2] if len(sys.argv) > 2 else 'v2'
http.server.ThreadingHTTPServer(('127.0.0.1', port), functools.partial(Handler, directory=root)).serve_forever()
