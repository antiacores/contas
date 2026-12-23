-- Pagos con Apple Pay: lectura del monto, clave por persona y tarjetas.
do $$
declare
  item record;
begin
  for item in select * from (values
    ('$85.50', 85.50, null), ('$1,250', 1250, null), ('$1,250.5', 1250.50, null), ('MX$12,345.60', 12345.60, 'MXN'),
    ('1.250,50 €', 1250.50, 'EUR'), ('USD 10.00', 10, 'USD'), ('10.00 USD', 10, 'USD'), ('US$7', 7, 'USD'),
    ('85.5', 85.50, null), ('85', 85, null), ('$0.00', null, null), ('', null, null), ('-$50.00', null, null),
    ('Sin monto', null, null), ('99999999999999999999', null, null)
  ) as cases (input, amount, currency) loop
    assert parse_wallet_amount(item.input) is not distinct from item.amount::numeric, 'monto de ' || item.input;
    assert parse_wallet_currency(item.input) is not distinct from item.currency, 'moneda de ' || item.input;
  end loop;
end;
$$;

begin;
insert into accounts (id, user_id, name, type, currency) values
  ('00000000-0000-0000-0000-0000000000a1', '00000000-0000-0000-0000-000000000001', 'Tarjeta de Ana', 'credito', 'MXN'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-000000000002', 'Tarjeta de Beto', 'credito', 'MXN');
insert into categories (id, user_id, name, type) values
  ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-000000000001', 'Café', 'gasto');

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
insert into wallet_access (timezone) values ('America/Mexico_City');
do $$
begin
  begin
    update wallet_access set key = 'facil';
    raise exception 'dejó escoger la clave';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from wallet_access;
    insert into wallet_access (timezone) values ('Marte/Olimpo');
    raise exception 'aceptó una zona horaria inventada';
  exception when invalid_parameter_value then null;
  end;
end;
$$;
select set_config('prueba.ana', key, true) from wallet_access;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
do $$
begin
  assert (select count(*) = 0 from wallet_access), 'nadie ve la clave de otra persona';
end;
$$;
insert into wallet_access (timezone) values ('America/Mexico_City');
select set_config('prueba.beto', key, true) from wallet_access;

-- El iPhone no tiene sesión: entra como anon y solo con la clave.
set local request.jwt.claims = '{}';
set local role anon;
do $$
begin
  assert register_wallet_payment('otra', '$10', 'Oxxo', 'BBVA') like 'Contas no reconoce%', 'clave inventada';
  assert register_wallet_payment(null, '$10', 'Oxxo', 'BBVA') like 'Contas no reconoce%', 'sin clave';
  assert register_wallet_payment(current_setting('prueba.ana')) like 'Contas está conectada%', 'prueba a mano';
  assert register_wallet_payment(current_setting('prueba.ana'), '$85.50', 'Café Punta', 'BBVA') like 'Pago recibido%', 'tarjeta nueva';
  assert register_wallet_payment(current_setting('prueba.ana'), '$40.00', 'Café Punta', 'BBVA') like 'Pago recibido%', 'segundo pago';
  assert register_wallet_payment(current_setting('prueba.ana'), 'USD 10.00', 'Hotel', 'BBVA') like 'Pago recibido%', 'otra moneda';
  assert register_wallet_payment(current_setting('prueba.beto'), '$99.00', 'Oxxo', 'BBVA') like 'Pago recibido%', 'pago de Beto';
  begin
    perform 1 from public.wallet_access;
    raise exception 'sin sesión se pueden leer las claves';
  exception when insufficient_privilege then null;
  end;
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
do $$
declare
  first_payment uuid;
begin
  assert (select count(*) = 3 from wallet_payments), 'cada quien ve solo sus pagos por completar';
  assert (select count(*) = 0 from movements), 'sin cuenta todavía no hay gasto';
  select id into first_payment from wallet_payments where amount = 85.50;

  begin
    perform settle_wallet_payment(first_payment, '00000000-0000-0000-0000-0000000000b1', 85.50);
    raise exception 'aceptó la cuenta de otra persona';
  exception when sqlstate 'PT409' then null;
  end;

  assert settle_wallet_payment(first_payment, '00000000-0000-0000-0000-0000000000a1', 85.50) = 2, 'anota también el otro pago de la tarjeta';
  assert (select sum(amount) = 125.50 from movements where type = 'gasto'), 'los dos gastos';
  assert (select array_agg(merchant) = array['Hotel'] from wallet_payments), 'el de otra moneda espera su monto';
  begin
    perform settle_wallet_payment(first_payment, '00000000-0000-0000-0000-0000000000a1', 85.50);
    raise exception 'anotó dos veces el mismo pago';
  exception when sqlstate 'PT409' then null;
  end;
  update movements set category_id = '00000000-0000-0000-0000-0000000000c1' where amount = 40;
end;
$$;

set local request.jwt.claims = '{}';
set local role anon;
do $$
begin
  assert register_wallet_payment(current_setting('prueba.ana'), '$1,020.00', 'CAFÉ PUNTA', 'BBVA')
    = 'Anotado: CAFÉ PUNTA, $1,020.00 en Tarjeta de Ana', 'tarjeta conocida';
  assert register_wallet_payment(current_setting('prueba.ana'), '', 'Metro', 'BBVA') like 'Pago recibido%', 'sin monto';
end;
$$;

set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
do $$
begin
  assert (select category_id = '00000000-0000-0000-0000-0000000000c1'
      and account_id = '00000000-0000-0000-0000-0000000000a1'
      and date = (now() at time zone 'America/Mexico_City')::date
    from movements where amount = 1020), 'repite la categoría del comercio y usa el día local';
end;
$$;

-- Al desconectar, la clave deja de servir.
delete from wallet_access;
set local request.jwt.claims = '{}';
set local role anon;
do $$
begin
  assert register_wallet_payment(current_setting('prueba.ana'), '$1', 'Oxxo', 'BBVA') like 'Contas no reconoce%', 'clave borrada';
end;
$$;
rollback;
