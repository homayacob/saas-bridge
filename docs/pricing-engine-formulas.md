# Glass-box pricing engine: formula sheet (v1 for Buildathon, v2 roadmap)

Purpose: turn live competitor data (Scrape.do) into a price decision that a category team can see, tune and approve. Every number shows its formula and its sources. Theory: IO for Financial Markets lectures (Lecture 2 Monopoly, Lecture 3 Static Competition, Lecture 4 Dynamic Competition) and Pindyck and Rubinfeld ch 2 (elasticity). See `economics-sources-index.md`.

Two modes:
- Team mode: all weights, thresholds and assumptions are visible sliders.
- Autopilot mode: same formulas with default values, output is one recommended price plus a one-sentence reason.
- In both modes a human approves. The engine never reprices automatically (see Guardrails).

## 0. Inputs per SKU

| Symbol | Meaning | Source |
|---|---|---|
| p0 | Our current price (gross, incl. VAT) | Input link (schema.org Product) |
| p_i, s_i | Competitor i price and in-stock flag (1/0) | Scrape.do, 2+ sources |
| ship_i | Shipping charged to buyer (0 if free) | Scraped |
| conf_i | Match confidence (GTIN = 1.0, model code + variant = 0.8, name only = 0.5) | Matching step |
| c | Unit cost, VAT-exclusive (optional) | Team input |
| k | Channel commission rate on VAT-exclusive price (0 for own site) | Team input or channel default |
| v | VAT rate (default 0.20) | Default |
| m_min | Minimum margin on net revenue (default 0.10) | Team input |
| eps | Firm-level price elasticity of demand (optional) | Own sales data, or category default |

Effective competitor price: e_i = p_i + ship_i. Use only competitors with conf_i >= 0.8 in the decision; show the rest greyed out.

## 1. Market position (descriptive)
- In-stock set S = { e_i : s_i = 1, conf_i >= 0.8 }.
- Report min, P25, median (P50), P75, max of S.
- Position index: PI = (p0 - P50) / P50. Shown as "x% above/below the in-stock median".
- Gap to cheapest in-stock: g = (p0 - min(S)) / min(S).

## 2. Bertrand check (identical SKU)
With homogeneous products and price competition, buyers go to the lowest price and undercutting drives price toward marginal cost (Bertrand paradox). Same GTIN on different sites is close to homogeneous.
- Flag "price pressure" when g > 3% and we have no differentiation advantage (section 4).

## 3. Edgeworth check (stock-outs as capacity constraints)
Capacity constraints break the Bertrand result; a rival that cannot supply cannot steal demand.
- Out-of-stock competitors are excluded from S.
- Opportunity flag: "n of the cheaper competitors are out of stock". The reference price becomes the cheapest in-stock price, not the cheapest listed price.

## 4. Differentiation premium
Product differentiation (vertical: quality and reputation; horizontal: features and convenience; spatial: delivery speed) lets a seller hold p > MC.
- delta = sum_j ( w_j * a_j ), a_j in {0,1} for advantages: free shipping, faster delivery, longer warranty, higher seller rating, installments.
- Default weights 0.5% to 1% each, cap delta at 5%. Weights are a heuristic and labelled as such in the UI; the team tunes them.

## 5. Cost floor (only when c is given)
Net revenue per unit: net = p / (1 + v) * (1 - k). Profit = net - c - ship_own. Margin on net = profit / net.

  p_floor = (1 + v) * (c + ship_own) / ( (1 - k) * (1 - m_min) )

Simplification: Turkish marketplaces also charge VAT on the commission itself; v1 ignores this and says so in the UI.

## 6. Lerner markup (only when eps is known) — v2
MR = P (1 + 1/eps). MR = MC gives (P - MC) / P = -1 / eps, so P* = MC * eps / (1 + eps), valid for eps < -1.
- v1 without sales data: eps is an optional slider with a category default, clearly marked "assumption".
- Implementation note: with commission k > 0, the gross Lerner price consistent with §5 is (1 + v) * P* / (1 - k).

## 7. Recommendation (autopilot)

  ref       = min(S)                              (cheapest in-stock, high-confidence match)
  candidate = ref * (1 + delta)
  if eps known: candidate = min(candidate, P*_gross)  where P*_gross = (1 + v) * P*
  final     = max( p_floor, min( candidate, P75(S) ) )

- If p_floor > P75(S): flag "not competitive at current cost" instead of a price.
- Sentence: "Recommended {final} TL ({change} vs now). Cheapest in-stock rival is {ref} TL at {site}; {n} cheaper rivals are out of stock; your floor at {m_min} margin is {p_floor} TL." Every number links to its source page and scrape timestamp.

## 8. Guardrails (Lecture 4 and Turkish competition law)
- Repeated price matching between sellers can sustain tacit collusion.
- The Turkish Competition Authority closed its Trendyol investigation with commitments that automatic pricing stays optional for sellers and that pricing rules cannot target specific sellers (rekabet.gov.tr, 28 Nov 2024).
- Therefore: recommendations only, human approval, no rule of the form "always undercut seller X", floor anchored on our own cost, every decision logged with its rationale.

## 9. Worked example (illustrative numbers, not real prices) — unit test
JBL Flip 6, own site (k = 0), v = 0.20, c = 3,300 TL, ship_own = 0, m_min = 0.10, p0 = 4,499 TL.
Competitors: A 4,299 in stock; B 4,199 out of stock; C 4,399 in stock; D 4,599 in stock. All GTIN matches, free shipping.
1. S = {4,299; 4,399; 4,599}. Median 4,399. PI = +2.3%. g = +4.7%. P75 = 4,499 (linear interpolation).
2. Bertrand flag: g > 3%, price pressure.
3. Edgeworth: B (4,199) is out of stock, so ref = 4,299.
4. delta: 2-year warranty, delta = 2%. candidate = 4,385.
5. p_floor = 1.2 * 3,300 / (1 * 0.9) = 4,400.
6. If eps = -12: P*_gross = 4,320 (v2 only).
7. final = 4,400. Check: net = 3,666.67; profit = 366.67; margin = 10.0%.

## 10. Our own SaaS pricing
Versioning menu (second-degree price discrimination): tiers by number of tracked SKUs and refresh frequency, API access in the top tier. Prices are hypotheses until validated.

## Build scope
- v1 (today): sections 1 to 5 and 7, eps slider optional, guardrail text in UI.
- v2: section 6 with real elasticity; learning from outcomes of approved price changes only once real feedback data exists.
