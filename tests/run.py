"""Start `astro preview` on :4329 (production build), run a command, then stop the server.
Usage: python tests/run.py <command...>     e.g. python tests/run.py python tests/shoot.py 1"""
import subprocess, sys, time, urllib.request, os

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
srv = subprocess.Popen("npx astro preview --port 4329 --host 127.0.0.1", cwd=SITE, shell=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
try:
    for _ in range(60):
        try:
            urllib.request.urlopen("http://127.0.0.1:4329/", timeout=1); break
        except Exception:
            time.sleep(0.5)
    code = subprocess.call(sys.argv[1:], cwd=SITE)
finally:
    # stop the whole process tree we started (Windows)
    subprocess.call(f"taskkill /PID {srv.pid} /T /F", shell=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
sys.exit(code)
