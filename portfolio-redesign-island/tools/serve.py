"""Local dev server: python3 tools/serve.py [port] [--open]

Python's own http.server sends no Cache-Control, so browsers may keep
showing an old copy of a page after a rebuild. This one tells them to
check for a new copy on every load.
"""
import functools
import http.server
import os
import sys
import webbrowser


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        super().end_headers()


args = [arg for arg in sys.argv[1:] if arg != "--open"]
port = int(args[0]) if args else 4322
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
handler = functools.partial(NoCache, directory=root)
with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as server:
    url = f"http://localhost:{server.server_port}/"
    print(f"Portfolio running at {url}  Press Control-C to stop.", flush=True)
    if "--open" in sys.argv:
        webbrowser.open(url)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
