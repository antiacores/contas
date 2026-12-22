-- Las fotos de comprobantes solo las ve, agrega y borra su dueño.
begin;
set local role authenticated;
set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
insert into storage.objects (bucket_id, name) values ('comprobantes', '00000000-0000-0000-0000-000000000001/a.jpg');

do $$
declare
  borradas int;
begin
  assert (select count(*) from storage.objects) = 1, 'la dueña ve su foto';
  begin
    insert into storage.objects (bucket_id, name) values ('comprobantes', '00000000-0000-0000-0000-000000000002/b.jpg');
    assert false, 'nadie guarda en la carpeta de otra persona';
  exception when insufficient_privilege then null;
  end;

  set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000002"}';
  assert (select count(*) from storage.objects) = 0, 'otra persona no la ve';
  delete from storage.objects;
  get diagnostics borradas = row_count;
  assert borradas = 0, 'otra persona no la borra';

  set local request.jwt.claims = '{"sub": "00000000-0000-0000-0000-000000000001"}';
  delete from storage.objects;
  get diagnostics borradas = row_count;
  assert borradas = 1, 'la dueña sí la borra';
end;
$$;
rollback;
