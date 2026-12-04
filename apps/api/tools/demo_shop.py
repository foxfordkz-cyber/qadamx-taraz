# ruff: noqa: E501
"""Repeatable SYNTHETIC demo shop "Демо дүкен" for one owner. Prints SQL; touches nothing itself.

    python -m tools.demo_shop create --owner <user uuid> [--today 2026-12-04] > create.sql
    python -m tools.demo_shop remove --owner <user uuid> > remove.sql

Everything is keyed by a business id derived from the owner id, so `remove` deletes only this
shop (operations, customers, catalog, inquiries, membership, business) and never another one.
`create` refuses to run if that business already exists (run `remove` first). All names are
fictional, there are no phone numbers, and the shop is marked is_demo=true: the data are not
evidence of real-world model accuracy. Money is integer tiyn; every sale keeps
0 <= paid <= total, repayments never exceed what is still owed, and reversed sales have no
active repayments, the same invariants the API enforces.
"""

import argparse
import json
import sys
from datetime import date, datetime
from uuid import UUID, uuid5
from zoneinfo import ZoneInfo

NS = UUID("6f1c2a52-6b38-4c38-9f37-1b1d5d1a9d10")
TZ = ZoneInfo("Asia/Almaty")
DAYS = 150
SLUG_PREFIX = "demo-dukeni-"

FIRST = [
    "Айгүл",
    "Бақыт",
    "Гүлнар",
    "Дәурен",
    "Ерлан",
    "Жанар",
    "Зәуре",
    "Қайрат",
    "Ләззат",
    "Мақсат",
    "Нұрлан",
    "Олжас",
    "Перизат",
    "Райхан",
    "Сәуле",
    "Талғат",
    "Ұлжан",
    "Фариза",
    "Хадиша",
    "Шолпан",
    "Әсел",
    "Бекжан",
    "Гаухар",
    "Дина",
    "Ержан",
    "Жұлдыз",
    "Ислам",
    "Камила",
    "Ләйла",
    "Мадина",
]
LAST = ["А.", "Б.", "Д.", "Е.", "Ж.", "К.", "М.", "Н.", "С.", "Т."]
PRODUCTS = [
    ("Ұн 1 сорт, 2 кг", "Мука 1 сорт, 2 кг", 120000),
    ("Қант, 1 кг", "Сахар, 1 кг", 55000),
    ("Күріш, 1 кг", "Рис, 1 кг", 70000),
    ("Шай, 250 г", "Чай, 250 г", 160000),
    ("Май, 1 л", "Масло, 1 л", 95000),
    ("Макарон, 400 г", "Макароны, 400 г", 38000),
    ("Сүт, 1 л", "Молоко, 1 л", 52000),
    ("Жұмыртқа, 10 дана", "Яйца, 10 шт", 85000),
    ("Нан", "Хлеб", 25000),
    ("Сабын", "Мыло", 30000),
    ("Тұз, 1 кг", "Соль, 1 кг", 15000),
    ("Қарақұмық, 1 кг", "Гречка, 1 кг", 90000),
]
WEEKDAY_TRAFFIC = [0.9, 0.85, 0.95, 1.0, 1.25, 1.45, 0.55]  # Mon..Sun


def ids(owner):
    return uuid5(NS, f"business:{owner}")


def q(value):
    return "'" + str(value).replace("'", "''") + "'"


def arr(values, cast="text"):
    return "array[" + ", ".join(q(v) if cast == "text" else str(v) for v in values) + f"]::{cast}[]"


def create_sql(owner, today, seed=0.42):
    """One PL/pgSQL block: the database generates the rows (deterministic with setseed)."""
    business = ids(owner)
    slug = SLUG_PREFIX + str(business)[:8]
    names = [f"{FIRST[i % 30]} {LAST[(i * 7 + i // 30) % 10]}" for i in range(60)]
    name_i18n = json.dumps({"kk": "Демо дүкен", "ru": "Демо-магазин"}, ensure_ascii=False)
    desc = "СИНТЕТИКАЛЫҚ ДЕРЕКТЕР / СИНТЕТИЧЕСКИЕ ДАННЫЕ: ойдан шығарылған клиенттер мен сатылым."
    items = ", ".join(
        f"(gen_random_uuid(), b, {q(ru)}, {p}, true, true, "
        f"{q(json.dumps({'kk': kk, 'ru': ru}, ensure_ascii=False))}::jsonb)"
        for kk, ru, p in PRODUCTS
    )
    return f"""begin;
do $$
declare
  b uuid := {q(business)}; o uuid := {q(owner)}; today date := {q(today)};
  names text[] := {arr(names)};
  pnames text[] := {arr([p[1] for p in PRODUCTS])};
  prices bigint[] := {arr([p[2] for p in PRODUCTS], "bigint")};
  traffic float8[] := {arr(WEEKDAY_TRAFFIC, "float8")};
  custs uuid[] := '{{}}'; d date; k int; n int; i int; j int; p int; total bigint; paid bigint;
  cust uuid; r float8; sid uuid; label text; rec record; amt bigint; found boolean;
begin
  if exists (select 1 from qadam.businesses where id = b) then
    raise exception 'demo shop exists: run remove first';
  end if;
  if to_regclass('auth.users') is not null then
    execute 'select exists (select 1 from auth.users where id = $1)' into found using o;
    if not found then raise exception 'owner not found'; end if;
  end if;
  perform setseed({seed});
  insert into qadam.businesses (id, slug, name, category, description, is_demo, is_public, name_i18n)
  values (b, {q(slug)}, 'Демо дүкен', 'grocery', {q(desc)}, true, false, {q(name_i18n)}::jsonb);
  insert into qadam.memberships (user_id, business_id, role) values (o, b, 'owner');
  for i in 1..60 loop
    custs := custs || gen_random_uuid();
    insert into qadam.customers (id, business_id, display_name, note)
    values (custs[i], b, names[i], 'Ойдан шығарылған клиент / Вымышленный клиент');
  end loop;
  insert into qadam.catalog_items (id, business_id, name, price_minor, available, is_demo, name_i18n)
  values {items};
  for k in 0..{DAYS - 1} loop
    d := today - {DAYS} + k;
    continue when random() < 0.06;  -- quiet day
    n := greatest(0, round((7 + 2 * (random() + random() + random() - 1.5))
         * traffic[extract(isodow from d)::int] * (1 + k / {DAYS}.0 * 0.15)));
    for i in 1..n loop
      total := 0; label := '';
      for j in 1..(1 + floor(random() * 4))::int loop
        p := 1 + floor(random() * {len(PRODUCTS)})::int;
        total := total + prices[p] * (1 + floor(random() * 3))::int;
        label := label || case when label = '' then '' else ', ' end || pnames[p];
      end loop;
      r := random();
      if r < 0.55 then
        cust := null; paid := total;
      else
        cust := case when random() < 0.7 then custs[1 + floor(random() * 25)::int]
                     else custs[1 + floor(random() * 60)::int] end;
        paid := case when r < 0.7 then total when r < 0.82 then 0
                     else round(total * (0.2 + random() * 0.6) / 100) * 100 end;
      end if;
      sid := gen_random_uuid();
      insert into qadam.operations (id, business_id, customer_id, sale_id, kind, sales_delta_minor,
        receipts_delta_minor, description, created_at, created_by)
      values (sid, b, cust, sid, 'sale', total, paid, label,
        (d + time '09:00') at time zone 'Asia/Almaty' + random() * interval '10 hours', o);
    end loop;
    -- Repayments never exceed what is still owed; about one debt in six is never repaid.
    for rec in
      select sale_id, min(customer_id::text)::uuid as customer_id,
             sum(sales_delta_minor - receipts_delta_minor) as owed
      from qadam.operations where business_id = b
      group by sale_id
      having sum(sales_delta_minor - receipts_delta_minor) > 0
         and max(created_at) < (d - 3 + time '00:00') at time zone 'Asia/Almaty'
    loop
      continue when random() > 0.05 or abs(hashtext(rec.sale_id::text)) % 6 = 0;
      amt := case when random() < 0.6 then rec.owed
                  else least(rec.owed, greatest(100, round(rec.owed * (0.3 + random() * 0.4) / 100) * 100)) end;
      insert into qadam.operations (id, business_id, customer_id, sale_id, kind, sales_delta_minor,
        receipts_delta_minor, description, created_at, created_by)
      values (gen_random_uuid(), b, rec.customer_id, rec.sale_id, 'repayment', 0, amt,
        'Қарызды төледі / Погашение долга',
        (d + time '09:00') at time zone 'Asia/Almaty' + random() * interval '10 hours', o);
    end loop;
  end loop;
  -- A few cancellations, only of sales without repayments (the API rule).
  for rec in
    select s.* from qadam.operations s
    where s.business_id = b and s.kind = 'sale'
      and not exists (select 1 from qadam.operations x where x.business_id = b
                      and x.sale_id = s.id and x.kind <> 'sale')
    order by md5(s.id::text) limit 6
  loop
    insert into qadam.operations (id, business_id, customer_id, sale_id, kind, sales_delta_minor,
      receipts_delta_minor, reversal_of, description, created_at, created_by)
    values (gen_random_uuid(), b, rec.customer_id, rec.id, 'reversal', -rec.sales_delta_minor,
      -rec.receipts_delta_minor, rec.id, 'Қате жазба, болдырмау / Ошибка, отмена',
      rec.created_at + interval '1 hour', o);
  end loop;
  insert into qadam.inquiries (id, business_id, visitor_name, contact, message, status, created_at,
    client_request_id)
  values
    (gen_random_uuid(), b, 'Сәуле', 'demo@example.invalid', 'Ұн 10 қап бар ма? / Есть 10 мешков муки?', 'new', now(), gen_random_uuid()),
    (gen_random_uuid(), b, 'Ерлан', 'demo@example.invalid', 'Күріш бағасы қанша? / Сколько стоит рис?', 'new', now() - interval '1 day', gen_random_uuid()),
    (gen_random_uuid(), b, 'Дина', 'demo@example.invalid', 'Жеткізу бар ма? / Есть доставка?', 'in_progress', now() - interval '3 days', gen_random_uuid()),
    (gen_random_uuid(), b, 'Мақсат', 'demo@example.invalid', 'Шай көтерме бағамен / Чай оптом', 'closed', now() - interval '9 days', gen_random_uuid());
end $$;
commit;"""


def remove_sql(owner):
    business = ids(owner)
    b = q(business)
    guard = (
        f"do $$ begin if exists (select 1 from qadam.businesses where id = {b} and not is_demo) "
        "then raise exception 'refusing: not a demo business'; end if; end $$;"
    )
    return "\n".join(
        [
            "begin;",
            guard,
            "alter table qadam.operations disable trigger user;",
            f"delete from qadam.operations where business_id = {b};",
            "alter table qadam.operations enable trigger user;",
            *(
                f"delete from qadam.{t} where business_id = {b};"
                for t in (
                    "idempotency_records",
                    "drafts",
                    "customer_creation_requests",
                    "research_feedback",
                    "inquiries",
                    "catalog_items",
                    "customers",
                    "memberships",
                )
            ),
            f"delete from qadam.businesses where id = {b} and is_demo;",
            "commit;",
        ]
    )


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("action", choices=("create", "remove", "id"))
    parser.add_argument("--owner", required=True, type=UUID)
    parser.add_argument("--today", type=date.fromisoformat, default=datetime.now(TZ).date())
    args = parser.parse_args(argv)
    if args.action == "id":
        print(ids(args.owner))
    elif args.action == "remove":
        print(remove_sql(args.owner))
    else:
        print(create_sql(args.owner, args.today))
    return 0


if __name__ == "__main__":
    sys.exit(main())
