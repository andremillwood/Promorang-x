-- Internal, read-only, lifetime acquisition funnel. Monetary outputs in JMD.
-- Reported completion value, card volume and platform fees overlap. Never add them.
-- Bank deposits, processor costs and externally invoiced services are outside this report.
with demand as (
 select offer, count(*) requests,
 count(*) filter(where state='completed') completed,
 sum(value_jmd) filter(where state='completed') reported_jmd
 from acquisition.requests group by offer
), payments as (
 select offer,
 count(*) filter(where status='review') under_review,
 sum(amount) filter(where request_id is not null and status in ('paid','settled')) gross,
 sum(fee) filter(where request_id is not null and status in ('paid','settled')) fees,
 sum(commission) filter(where request_id is not null and status in ('paid','settled')) commissions,
 sum(amount) filter(where request_id is null and status='settled') packs,
 sum(amount-fee-commission) filter(where request_id is not null and status='paid' and organizer_transfer is null) due
 from acquisition.bills group by offer
)
select coalesce(o.kind,'ALL') as action, count(distinct o.org) organizations,
 count(*) offers, coalesce(sum(d.requests),0) requests, coalesce(sum(d.completed),0) completed,
 coalesce(sum(d.reported_jmd),0) reported_jmd, coalesce(sum(p.gross),0)/100.0 card_sales_jmd,
 coalesce(sum(p.fees),0)/100.0 ticket_fees_jmd, coalesce(sum(p.packs),0)/100.0 pass_sales_jmd,
 coalesce(sum(p.commissions),0)/100.0 promoter_commissions_jmd, coalesce(sum(p.due),0)/100.0 organizer_pending_jmd,
 coalesce(sum(p.under_review),0) under_review
from acquisition.offers o left join demand d on d.offer=o.id left join payments p on p.offer=o.id
group by rollup(o.kind) order by grouping(o.kind), o.kind;
