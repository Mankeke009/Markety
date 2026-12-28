// Markety · desplegar como aplicación web con acceso «Solo yo».
const DOCUMENTO = '__DOCUMENTO__'
const ZONA = 'America/Santiago'

function privado_() {
  const correo = Session.getActiveUser().getEmail()
  if (!correo || correo !== Session.getEffectiveUser().getEmail()) {
    throw new Error('Usa la cuenta de Google que publicó el panel.')
  }
}

function doGet() {
  privado_()
  return HtmlService.createHtmlOutput(__CONTENIDO__)
    .setTitle('Resumen del negocio')
    .addMetaTag('viewport','width=device-width,initial-scale=1,viewport-fit=cover')
}

function consultar(dia) {
  privado_()
  const hoy = Utilities.formatDate(new Date(), ZONA, 'yyyy-MM-dd')
  if (!dia) dia = hoy
  if (typeof dia !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dia)) throw new Error('Fecha inválida')
  const libro = SpreadsheetApp.openById(DOCUMENTO)
  const config = libro.getSheetByName('MarketyPanel').getDataRange().getValues()
  const meta = JSON.parse(config[0][0])
  const o = meta.opciones
  const logo = o.marca ? config.slice(1).map(f=>f[0]).join('') : ''
  const resumen = libro.getSheetByName('Resumen')
  const fechas = resumen.getRange(1,1,resumen.getLastRow(),1).getValues()
  const pos = fechas.findIndex(f=>f[0]===dia)
  let ventas = null
  if (pos>0) {
    const fila = resumen.getRange(pos+1,1,1,25).getValues()[0]
    ventas = {}
    if (o.ventas) Object.assign(ventas,{total:fila[1],cantidad:fila[3]})
    if (o.ganancia) ventas.ganancia = fila[2]==='' ? null : fila[2]
    if (o.caja) ventas.estado = fila[5]
    if (o.productos) ventas.top = [7,13,19].map(k=>[0,2,4]
      .map(i=>[fila[k+i],fila[k+i+1]]).filter(x=>x[0]))
  }
  const agenda = o.proveedores ? libro.getSheetByName('Entregas').getDataRange().getValues()
    .slice(1).filter(f=>f[0]===dia && (f[3]==='Pago'?o.pagos:o.entregas))
    .sort((a,b)=>String(a[1]||'99').localeCompare(String(b[1]||'99'))) : []
  return {meta,logo,hoy,dia,ventas,agenda}
}
