begin;

update public.comerciantes as c
   set latitude = v.latitude, longitude = v.longitude
  from (values
    ('quiosque-do-russo',  -22.9357, -42.4805),
    ('escola-surf-saqua',  -22.9352, -42.4836),
    ('pousada-sol-sal',    -22.9350, -42.4790),
    ('mate-artesanal-ze',  -22.9356, -42.4865),
    ('cabana-vila-mar',    -22.9339, -42.4990),
    ('sup-lagoa-aventura', -22.9304, -42.4985)
  ) as v(slug, latitude, longitude)
 where c.slug = v.slug;

update public.comerciantes
   set categoria = 'Escola de Surf'
 where slug = 'sup-lagoa-aventura';

commit;

select nome_negocio as comercio, categoria, latitude, longitude
  from public.comerciantes
 where slug in ('quiosque-do-russo', 'escola-surf-saqua', 'pousada-sol-sal',
                'mate-artesanal-ze', 'cabana-vila-mar', 'sup-lagoa-aventura')
 order by nome_negocio;
