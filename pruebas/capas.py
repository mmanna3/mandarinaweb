"""
Dice qué capas guarda Safari de la página abierta en un iPhone simulado: cuánto pesa cada una, de qué elemento es y por qué la hizo.
Habla con el inspector de Safari. Cómo leerlo: docs/memoria.md.

  python3 pruebas/capas.py [UDID]                          las que más pesan ("booted" si no se dice cuál)
  python3 pruebas/capas.py UDID --quien SELECTOR CLASE     prueba uno por uno los elementos de SELECTOR y dice cuáles hacen pesar más de 5 MB a la capa CLASE
"""
import json, plistlib, socket, struct, subprocess, sys, time, uuid

udid = sys.argv[1] if len(sys.argv) > 1 and not sys.argv[1].startswith("--") else "booted"
enchufe = subprocess.run(["xcrun", "simctl", "getenv", udid, "RWI_LISTEN_SOCKET"], capture_output=True, text=True).stdout.strip()
s = socket.socket(socket.AF_UNIX); s.connect(enchufe); s.settimeout(12)
con, yo = str(uuid.uuid4()).upper(), str(uuid.uuid4()).upper()


def mandar(que, **a):
    b = plistlib.dumps({"__selector": que, "__argument": {**a, "WIRConnectionIdentifierKey": con}}, fmt=plistlib.FMT_BINARY)
    s.sendall(struct.pack(">I", len(b)) + b)


def leer(n):
    b = b""
    while len(b) < n:
        x = s.recv(n - len(b))
        if not x: raise EOFError
        b += x
    return b


def recibir():
    m = plistlib.loads(leer(struct.unpack(">I", leer(4))[0]))
    return m["__selector"], m["__argument"]


mandar("_rpc_reportIdentifier:"); mandar("_rpc_getConnectedApplications:")
app = pagina = None
fin = time.time() + 12
while not pagina:
    if time.time() > fin: sys.exit("No hay ninguna página abierta en Safari")
    que, a = recibir()
    if "ApplicationList" in que:
        for k in a["WIRApplicationDictionaryKey"]: mandar("_rpc_forwardGetListing:", WIRApplicationIdentifierKey=k)
    if que == "_rpc_applicationConnected:": mandar("_rpc_forwardGetListing:", WIRApplicationIdentifierKey=a["WIRApplicationIdentifierKey"])
    if "SentListing" in que:
        for p in a["WIRListingKey"].values():
            if p.get("WIRURLKey", "").startswith("http"): app, pagina = a["WIRApplicationIdentifierKey"], p["WIRPageIdentifierKey"]
mandar("_rpc_forwardSocketSetup:", WIRApplicationIdentifierKey=app, WIRPageIdentifierKey=pagina, WIRSenderKey=yo, WIRAutomaticallyPause=False)


def aviso():
    while True:
        que, a = recibir()
        if que == "_rpc_applicationSentData:": return json.loads(a["WIRMessageDataKey"])


destino = None
while not destino:
    e = aviso()
    if e.get("method") == "Target.targetCreated" and e["params"]["targetInfo"]["type"] == "page": destino = e["params"]["targetInfo"]["targetId"]
ultimo = 0


def pedir(metodo, **p):
    global ultimo
    ultimo += 1
    m = {"id": ultimo + 10000, "method": "Target.sendMessageToTarget", "params": {"targetId": destino, "message": json.dumps({"id": ultimo, "method": metodo, "params": p})}}
    mandar("_rpc_forwardSocketData:", WIRApplicationIdentifierKey=app, WIRPageIdentifierKey=pagina, WIRSenderKey=yo, WIRSocketDataKey=json.dumps(m).encode())
    while True:
        e = aviso()
        if e.get("method") == "Target.dispatchMessageFromTarget":
            r = json.loads(e["params"]["message"])
            if r.get("id") == ultimo: return r.get("result", r)


def nombre(nodo):
    a = pedir("DOM.getAttributes", nodeId=nodo).get("attributes", [])
    d = dict(zip(a[::2], a[1::2]))
    return d.get("class") or d.get("id") or "(la página)"


def capas(): return pedir("LayerTree.layersForNode", nodeId=raiz).get("layers", [])


def correr(js): return pedir("Runtime.evaluate", expression=js, returnByValue=True)["result"].get("value")


pedir("DOM.enable")
raiz = pedir("DOM.getDocument")["root"]["nodeId"]
pedir("LayerTree.enable")

if "--quien" in sys.argv:
    i = sys.argv.index("--quien")
    todos, clase = f"[...document.querySelectorAll({json.dumps(sys.argv[i + 1])})]", sys.argv[i + 2]
    try:
        for n in range(int(correr(f"{todos}.length"))):
            # Los lienzos quedan siempre: sin ellos la página no tiene qué guardar.
            cual = correr(f"{todos}.map((e, i) => {{ e.style.display = i === {n} || e.tagName === 'CANVAS' ? '' : 'none'; return e.getAttribute('class'); }})[{n}]")
            time.sleep(0.3)
            for c in capas():
                if c["memory"] > 5e6 and clase in nombre(c["nodeId"]): print(f"{c['memory'] / 1e6:7.1f} MB con {cual}")
    finally:
        correr(f"{todos}.forEach((e) => {{ e.style.display = ''; }})")
    sys.exit()

todas = sorted(capas(), key=lambda c: -c["memory"])
print(f"{sum(c['memory'] for c in todas) / 1e6:7.1f} MB en {len(todas)} capas")
for c in todas[:10]:
    if c["memory"] < 3e5: break
    b, por = c["compositedBounds"], pedir("LayerTree.reasonsForCompositingLayer", layerId=c["layerId"]).get("compositingReasons", {})
    print(f"{c['memory'] / 1e6:7.1f} MB  {b['width']:.0f}×{b['height']:.0f}  {nombre(c['nodeId'])}  [{', '.join(por)}]")
