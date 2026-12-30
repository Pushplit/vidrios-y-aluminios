-- registrado_en lo pone el servidor y la fecha de un movimiento no puede ser futura.

-- Fechas de movimientos confiables: registrado_en siempre es la hora del servidor
-- (no la manda el cliente) y la fecha del movimiento no puede ser futura.
-- Se permiten fechas pasadas para registrar tarde. 5 minutos de margen por relojes desfasados.
create function movimientos_fechas()
returns trigger
language plpgsql set search_path = '' as $$
begin
  new.registrado_en := now();
  if new.fecha > now() + interval '5 minutes' then
    raise exception 'La fecha del movimiento no puede ser futura'
      using errcode = '22023';
  end if;
  return new;
end
$$;

create trigger movimientos_fechas
  before insert on movimientos
  for each row execute function movimientos_fechas();

revoke execute on function movimientos_fechas() from public, anon, authenticated;
