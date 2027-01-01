"""Preview the Brainware chapter on this computer. Requires Python 3.9+."""

import argparse
import errno
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import webbrowser


class ChapterFiles(SimpleHTTPRequestHandler):
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".webp": "image/webp",
        ".woff2": "font/woff2",
        ".js": "text/javascript",
        ".css": "text/css",
    }

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class ChapterServer(ThreadingHTTPServer):
    # On Windows, socket address reuse can route requests to an older preview.
    allow_reuse_address = False


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--no-browser", action="store_true", help="Print the URL without opening a browser")
    args = parser.parse_args()
    root = Path(__file__).resolve().parent / "site"
    handler = partial(ChapterFiles, directory=str(root))
    try:
        server = ChapterServer(("127.0.0.1", 4173), handler)
    except OSError as error:
        if error.errno != errno.EADDRINUSE and getattr(error, "winerror", None) != 10048:
            raise
        server = ChapterServer(("127.0.0.1", 0), handler)

    with server:
        address = f"http://127.0.0.1:{server.server_port}/"
        print(f"Brainware Student Collective  {address}", flush=True)
        print("Press Ctrl+C to close the preview.", flush=True)
        if not args.no_browser:
            webbrowser.open(address)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
