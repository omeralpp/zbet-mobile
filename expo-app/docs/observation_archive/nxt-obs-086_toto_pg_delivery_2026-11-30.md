# NXT-OBS-086 — PostgreSQL Toto delivery, 2026-11-30

Closed after one verified PostgreSQL-era Toto notification. The read-only scheduler health response reported a successful run of `ZBET_P_TOTO_AUTO` for program 371, version 2, at 12:49 Istanbul. The event completed at `2026-11-30T09:49:53.490Z`. Recomputing the idempotency key with the deployed sender algorithm matched one completed entry in the BFF delivery ledger at `2026-11-30T09:49:53.474Z`. The entry recorded one matched device, one delivery and zero failures. This check used the local scheduler and the existing notification ledger in read-only mode. The receipt records provider acceptance. Phone display was outside this check.

The 10 targeted Toto, sender, notification service and router tests passed.

| ID | Tarih | Alan | Tespit / beklenen kanıt | Öncelik | Durum |
| --- | --- | --- | --- | --- | --- |
| NXT-OBS-086 | 2026-08-12 | Toto notification idempotency çakışması | Kök neden Toto producer kimliğindedir: aynı gün aynı başlık/gövde stabil Toto olay kimliği taşımadığı için duplicate anahtarına düşebilir. Düzeltme ve SAP aktivasyonu yalnız `BTB Toto - Aktif` sahipliğindedir; Mobile bu iş kararını ilerletmez. Re-gated 2026-11-29 (SAP retired): the PostgreSQL Toto port sends Toto notices with a stable event id `toto:<gc>:<version>:<hash>` (`core/toto/update.js`), which the idempotency key includes, so the original cause (no stable Toto event identity) is addressed in code. Next: confirm one PG-era Toto notice and close, or reopen with a duplicate; Toto ownership of the producer is unchanged. Status before 2026-11-29: DEFERRED. | HIGH | OBSERVED |
