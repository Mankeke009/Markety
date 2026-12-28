"""Un único trabajador por proceso. La caja nunca espera a Google."""
from threading import Event, RLock, Thread
from fastapi import HTTPException
from . import sheets, panel
from .seguro import CLIENTE, CUENTA, guardar, leer


class Servicio:
    def __init__(self, archivo=CUENTA):
        self.archivo = archivo
        self.lock = RLock()
        self.despertar = Event()
        self.fin = Event()
        self.trabajo = ""
        self.error = ""
        self.pedido = ""
        self.hilo = None
        self.datos = {}

    def iniciar(self):
        self.fin.clear()
        if self.archivo.exists():
            try:
                self.datos = leer(self.archivo)
            except Exception:
                self.error = "Windows no pudo abrir la vinculación. Desvincula y vuelve a autorizar."
        if self.datos.get("activo"):
            self.solicitar("enviar")

    def detener(self):
        self.fin.set()
        self.despertar.set()
        if self.hilo:
            self.hilo.join(timeout=1)

    def estado(self):
        with self.lock:
            d = self.datos
            return dict(panel=d.get("panel"), enlace=d.get("enlace",""), disponible=CLIENTE.exists(), vinculado=bool(d.get("token")),
                        activo=d.get("activo",False), minutos=d.get("minutos",60),
                        ultima=d.get("ultima"), documento=d.get("documento"),
                        trabajo=self.trabajo or self.pedido, error=self.error,
                        jornadas=len(d.get("versiones",{})))

    def actualizar(self, **valores):
        with self.lock:
            nuevo = {**self.datos, **valores}
            guardar(self.archivo,nuevo)
            self.datos = nuevo

    def configurar_panel(self, opciones, enlace):
        with self.lock:
            if not self.datos.get("documento"):
                raise HTTPException(409,"Sincroniza primero la hoja de este negocio.")
            if self.trabajo or self.pedido:
                raise HTTPException(409,"Espera a que termine el envío.")
            self.actualizar(panel=opciones,enlace=enlace)
            self.solicitar("enviar")

    def solicitar(self, accion, minutos=60):
        with self.lock:
            if self.trabajo or self.pedido:
                raise HTTPException(409,"Espera a que termine la operación actual.")
            if accion=="desvincular":
                self.archivo.unlink(missing_ok=True)
                self.datos = {}
                self.error = ""
                self.despertar.set()
                return
            if accion=="vincular":
                if not CLIENTE.exists():
                    raise HTTPException(409,"Instala primero el cliente de Google para Markety.")
            elif not self.datos.get("token"):
                raise HTTPException(409,"Vincula Google antes de sincronizar.")
            if accion in ("activar","pausar"):
                self.actualizar(activo=accion=="activar", minutos=minutos)
                if accion=="pausar":
                    self.despertar.set()
                    return
                accion="enviar"
            self.pedido = accion
            self.despertar.set()
            if not self.hilo or not self.hilo.is_alive():
                self.hilo = Thread(target=self.bucle,daemon=True,name="Markety-Sheets")
                self.hilo.start()

    def cierre(self):
        with self.lock:
            if self.datos.get("activo"):
                self.pedido = "enviar"
                self.despertar.set()

    def bucle(self):
        espera = None
        while not self.fin.is_set():
            evento = self.despertar.wait(espera)
            with self.lock:
                self.despertar.clear()
                if self.fin.is_set():
                    return
                if not self.pedido and (evento or not self.datos.get("activo")):
                    espera = None
                    continue
                self.trabajo = self.pedido or "enviar"
                self.pedido = ""
                self.error = ""
            try:
                self.ejecutar()
            except sheets.VinculacionCaducada:
                self.error = "Reautoriza con la cuenta original y comprueba el acceso a la hoja."
            except sheets.HojaInvalida:
                self.error = "Revisa las fechas de Resumen y los nombres reservados MarketyPanel y Entregas."
            except Exception:
                self.error = ("No se completó la autorización. Vuelve a intentarlo." if self.trabajo=="vincular"
                              else "No se pudo sincronizar. Comprueba la conexión y los permisos de Google.")
            with self.lock:
                self.trabajo = ""
                espera = None
                if self.datos.get("activo"):
                    espera = 120 if self.error else self.datos.get("minutos",60)*60

    def ejecutar(self):
        if self.trabajo=="vincular":
            token = sheets.autorizar()
            if self.fin.is_set():
                return
            cliente = sheets.conectar(token)
            if self.datos.get("documento"):
                cliente("GET","/"+self.datos["documento"]+"?fields=spreadsheetId")
            self.actualizar(token=token)
            if not self.datos.get("activo"):
                return
        else:
            cliente = sheets.conectar(self.datos["token"])
        if not self.datos.get("documento"):
            self.actualizar(documento=sheets.crear(cliente,"Markety · Resumen de ventas"))
        versiones, hora = sheets.enviar(cliente,self.datos["documento"],self.datos.get("versiones",{}))
        if self.datos.get("panel"):
            panel.escribir(cliente,self.datos["documento"],self.datos["panel"],hora,self.datos.get("minutos",60))
        self.actualizar(versiones=versiones, ultima=hora)


servicio = Servicio()
