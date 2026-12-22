import os
import sys
import subprocess
import time
from uuid import uuid4
import httpx

os.environ["POS_PROFILE"]="start-"+uuid4().hex
processes=[]
with httpx.Client(trust_env=False,timeout=3) as client:
    try:
        os.environ["POS_NO_BROWSER"]="1"
        for script,port in (("iniciar.cmd",8765),("frontend.cmd",5173)):
            url=f"http://127.0.0.1:{port}"
            try:
                client.get(url)
            except httpx.ConnectError:
                pass
            else:
                raise RuntimeError("Puerto en uso")
            proc=subprocess.Popen(["cmd.exe","/c",script],creationflags=subprocess.CREATE_NEW_PROCESS_GROUP,stdin=subprocess.DEVNULL)
            processes.append(proc)
            for _ in range(30):
                if proc.poll() is not None:
                    raise RuntimeError(script)
                try:
                    assert client.get(url+"/api/state").json()=={"setup":True}
                    assert 'id="root"' in client.get(url).text
                    if port==8765:
                        other={**os.environ,"POS_PROFILE":"other-"+uuid4().hex}
                        result=subprocess.run([sys.executable,"-m","backend.launch"],env=other,capture_output=True,timeout=10)
                        assert result.returncode and b"8765 no disponible" in result.stderr
                    print(script,"OK")
                    break
                except httpx.ConnectError:
                    time.sleep(.3)
            else:
                raise RuntimeError(script)
    finally:
        for proc in reversed(processes):
            if proc.poll() is None:
                subprocess.run(["taskkill","/PID",str(proc.pid),"/T","/F"],check=False)
