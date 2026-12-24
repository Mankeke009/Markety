"""Agrupa por tipo sin mezclar cantidades por peso con unidades."""


def accumulate(groups: dict, receipt: dict) -> None:
    # Prorrateo acumulado en CLP. La última línea absorbe el redondeo.
    subtotal = receipt["subtotal"]
    base = allocated = 0
    for line in receipt["lines"]:
        label = " ".join((line.get("category") or "").split()) or "Sin categoría"
        group = groups.setdefault(label.casefold(), dict(name=label, amount=0, units=0, grams=0))
        # Antes de la revisión 004 solo se vendían unidades y no se guardaba el importe.
        base += line["amount"] if "amount" in line else line["price"] * line["quantity"]
        target = (base * receipt["total"] + subtotal // 2) // subtotal
        group["amount"] += target - allocated
        allocated = target
        group["grams" if line.get("unit") == "kg" else "units"] += line["quantity"]
