import { Wallet, ReceiptText, ShoppingBag, TriangleAlert } from 'lucide-react'
const money = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP',
  maximumFractionDigits: 0,
})
const items = [
  ['Leche entera 1 L', 34, 1250],
  ['Arroz grado 1 kg', 22, 1690],
  ['Pan de molde', 16, 2390],
] as const

export function Demo() {
  return (
    <>
      <div className="notice">
        <TriangleAlert size={18} /> Demostración · Todas las cifras y productos
        son ficticios.
      </div>
      <div className="grid grid-cols-3 gap-4 my-5">
        {(
          [
            ['Ventas del día', money.format(384000), Wallet],
            ['Transacciones', '64', ReceiptText],
            ['Ticket promedio', money.format(6000), ShoppingBag],
          ] as const
        ).map(([label, value, Icon]) => (
          <section key={label}>
            <div className="flex justify-between items-center">
              {label}
              <Icon size={20} />
            </div>
            <strong>{value}</strong>
          </section>
        ))}
      </div>
      <div className="grid xl:grid-cols-2 gap-4">
        <section>
          <h2>Ventas de la semana</h2>
          <small>Miles de pesos · CLP</small>
          <div className="flex gap-3 mt-4 text-center">
            {[210, 295, 178, 340, 418, 465, 384].map((n, i) => (
              <div className="flex-1" key={i}>
                <div className="h-32 flex flex-col justify-end items-center text-xs">
                  {n}
                  <div
                    className="w-3/5 rounded-t-md mt-1"
                    style={{
                      height: n / 5,
                      background: i === 6 ? 'var(--accent)' : 'var(--brand)',
                    }}
                  />
                </div>
                <small>
                  {['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'][i]}
                </small>
              </div>
            ))}
          </div>
        </section>
        <section>
          <h2>Más vendidos del día</h2>
          <table>
            <thead>
              <tr>
                <th>Producto</th>
                <th>Unidades</th>
                <th>Venta</th>
              </tr>
            </thead>
            <tbody>
              {items.map(([name, q, p]) => (
                <tr key={name}>
                  <td>{name}</td>
                  <td>{q}</td>
                  <td>{money.format(q * p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  )
}
