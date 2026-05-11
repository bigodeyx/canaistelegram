UPDATE public.categories SET sort_order = sort_order + 100 WHERE is_adult = false;
UPDATE public.categories SET sort_order = CASE slug
  WHEN 'adulto-geral' THEN 1
  WHEN 'adulto-amadoras' THEN 2
  WHEN 'adulto-casais' THEN 3
  WHEN 'adulto-vendas' THEN 4
  WHEN 'adulto-lgbt' THEN 5
  WHEN 'adulto-fetiches' THEN 6
  ELSE sort_order
END WHERE is_adult = true;