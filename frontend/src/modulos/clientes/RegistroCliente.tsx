export function RegistroCliente({
  cancel,
  save,
}: {
  cancel: () => void
  save: (data: object) => void
}) {
  return (
    <form
      className="new-client"
      onSubmit={(e) => {
        e.preventDefault()
        const f = new FormData(e.currentTarget)
        save({
          name: String(f.get('name')).trim(),
          phone: String(f.get('phone')).trim(),
          ceiling: Number(f.get('ceiling')),
          due: Number(f.get('due')),
        })
      }}
    >
      <label>
        Nombre y apellido
        <input
          autoFocus
          required
          minLength={2}
          maxLength={80}
          pattern=".*\S.*\S.*"
          title="Escribe al menos dos caracteres."
          name="name"
          placeholder="Ej. Patricia Soto"
        />
      </label>
      <label>
        Teléfono <small>(opcional)</small>
        <input
          type="tel"
          name="phone"
          maxLength={25}
          placeholder="+56 9 1234 5678"
        />
      </label>
      <div className="client-pair">
        <label>
          Límite de crédito (CLP)
          <input
            type="number"
            min={0}
            max={999999999999}
            name="ceiling"
            required
            placeholder="Ej. 50000"
          />
        </label>
        <label>
          Día habitual de pago
          <input
            type="number"
            required
            min={1}
            max={31}
            name="due"
            defaultValue={30}
          />
        </label>
      </div>
      <small>El límite indica cuánto puede quedar debiendo el cliente.</small>
      <div className="client-actions">
        <button type="button" onClick={cancel}>
          Cancelar
        </button>
        <button className="primary">Guardar cliente</button>
      </div>
    </form>
  )
}
