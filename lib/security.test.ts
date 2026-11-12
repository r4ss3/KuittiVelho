import assert from "node:assert/strict"
import { describe, it } from "node:test"
import Stripe from "stripe"
import { isAdminEmail } from "./auth-policy"
import {
  appOrigin,
  clampStatus,
  entitlementFromStripeStatus,
  isSameOrigin,
  isTrustedBrowserMutation,
  isUuid,
  stripeCustomerId,
} from "./billing"
import { buildSummaryCsv, csvCell } from "./csv"
import { detectReceiptType, resolveReceiptType } from "./files"
import {
  applyRunningNumber,
  buildExportNames,
  sanitizeFilenamePart,
  suggestedBasename,
} from "./filenames"
import { clearRateLimits, takeToken } from "./rate-limit"
import { normalizeReceipt, parseModelJson } from "./receipts"
import { isSupabaseConfigured } from "./supabase/env"
import { canProcessReceipt, usageLabel } from "./usage"

describe("ylläpitäjän tunnistus", () => {
  it("hylkää tyhjän osoitteen", () => {
    assert.equal(isAdminEmail("a@example.com", ""), false)
    assert.equal(isAdminEmail("a@example.com", undefined), false)
    assert.equal(isAdminEmail(null, "a@example.com"), false)
  })

  it("vertailu ei välitä kirjainkoosta", () => {
    assert.equal(isAdminEmail("Oma@Example.com", "oma@example.com"), true)
  })

  it("hylkää eri osoitteen", () => {
    assert.equal(isAdminEmail("muu@example.com", "oma@example.com"), false)
  })
})

describe("käyttöraja", () => {
  it("näyttää jäljellä olevat ilmaiskuitit", () => {
    assert.equal(usageLabel(2, false), "Ilmaisia kuitteja jäljellä: 3 / 5")
    assert.equal(usageLabel(5, false), "Ilmaisia kuitteja jäljellä: 0 / 5")
    assert.equal(usageLabel(9, true), "Pro-tili: Rajaton käyttö")
  })

  it("estää kuudennen ilmaisen kuitin", () => {
    assert.equal(canProcessReceipt(4, false), true)
    assert.equal(canProcessReceipt(5, false), false)
    assert.equal(canProcessReceipt(5, true), true)
  })
})

describe("tiedostonimet", () => {
  it("poistaa polun ja vaaralliset merkit", () => {
    assert.equal(sanitizeFilenamePart("../../etc/passwd", "kuitti"), "etcpasswd")
    assert.equal(sanitizeFilenamePart("CON", "kuitti"), "kuitti")
    assert.equal(sanitizeFilenamePart("Äänekosken kauppa", "kuitti"), "Äänekosken_kauppa")
  })

  it("rakentaa kirjanpitonimen ja juoksevan numeron", () => {
    const name = suggestedBasename({ date: "2026-03-01", vendor: "K-Market", amount: 12.5 })
    assert.equal(name, "2026-03-01_K-Market_12.50")
    assert.equal(applyRunningNumber(0, true, name), "001_2026-03-01_K-Market_12.50")
  })

  it("ei anna kahdelle tiedostolle samaa nimeä", () => {
    const names = buildExportNames(
      [
        { basename: "kuitti", extension: "pdf" },
        { basename: "kuitti", extension: "pdf" },
      ],
      false,
    )
    assert.deepEqual(names, ["kuitti.pdf", "kuitti-2.pdf"])
  })
})

describe("csv", () => {
  it("estää kaavasyötteen ja käyttää puolipistettä", () => {
    assert.equal(csvCell('=HYPERLINK("http://evil")').startsWith(`"'=`), true)
    const csv = buildSummaryCsv([
      {
        voucher: "001",
        date: "2026-03-01",
        vendor: "=cmd",
        amount: 12.5,
        vatAmount: 1.69,
        filename: "001_kuitti.pdf",
        missingFields: ["Y-tunnus"],
        originalName: "kuitti.pdf",
      },
    ])
    assert.equal(csv.startsWith("\uFEFFTositenumero;Päivämäärä;"), true)
    assert.equal(csv.includes("01.03.2026"), true)
    assert.equal(csv.includes("12,50"), true)
    assert.equal(csv.includes("1,69"), true)
    assert.equal(csv.includes("Ei"), true)
  })
})

describe("tiedostotyyppi", () => {
  it("tunnistaa PDF-, JPEG- ja PNG-alkutavut", () => {
    assert.equal(detectReceiptType(Uint8Array.from([0x25, 0x50, 0x44, 0x46, 0x2d])), "application/pdf")
    assert.equal(detectReceiptType(Uint8Array.from([0xff, 0xd8, 0xff, 0x00])), "image/jpeg")
    assert.equal(
      detectReceiptType(Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
      "image/png",
    )
    assert.equal(detectReceiptType(Uint8Array.from([0x4d, 0x5a])), null)
  })

  it("hylkää ristiriitaisen mime-tyypin", () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    assert.equal(resolveReceiptType(png, "application/pdf"), null)
    assert.equal(resolveReceiptType(png, "image/png"), "image/png")
    assert.equal(resolveReceiptType(png, ""), "image/png")
  })
})

describe("kuitin normalisointi", () => {
  it("täydentää puuttuvat kirjanpitokentät", () => {
    const receipt = normalizeReceipt({
      date: "2026-02-31",
      vendor: "  K-Market  ",
      amount: "12,50",
      vatAmount: null,
      missingFields: ["Y-tunnus", "<script>"],
    })
    assert.equal(receipt.date, null)
    assert.equal(receipt.vendor, "K-Market")
    assert.equal(receipt.amount, 12.5)
    assert.equal(receipt.vatAmount, null)
    assert.deepEqual(receipt.missingFields, ["päivämäärä", "ALV-erittely", "Y-tunnus"])
  })

  it("hylkää ALVin, joka on suurempi kuin loppusumma", () => {
    const receipt = normalizeReceipt({
      date: "2026-03-01",
      vendor: "Kahvila",
      amount: 10,
      vatAmount: 14,
      missingFields: [],
    })
    assert.equal(receipt.vatAmount, null)
    assert.equal(receipt.missingFields.includes("ALV-erittely"), true)
  })

  it("lukee JSON-vastauksen myös koodilohkon keskeltä", () => {
    const parsed = parseModelJson('```json\n{"date":"2026-01-02","vendor":"A","amount":1,"vatAmount":0,"missingFields":[]}\n```')
    assert.equal((parsed as { vendor: string }).vendor, "A")
  })
})

describe("laskutus", () => {
  it("antaa Pro-oikeuden vain aktiiviselle ja kokeilulle", () => {
    assert.deepEqual(entitlementFromStripeStatus("active"), {
      isPro: true,
      subscriptionStatus: "active",
    })
    assert.equal(entitlementFromStripeStatus("past_due").isPro, false)
    assert.equal(clampStatus("Active!"), "active")
  })

  it("hyväksyy vain uuid- ja cus-tunnisteet", () => {
    assert.equal(isUuid("11111111-1111-4111-8111-111111111111"), true)
    assert.equal(isUuid("ei-uuid"), false)
    assert.equal(stripeCustomerId("cus_123"), "cus_123")
    assert.equal(stripeCustomerId("user_123"), null)
  })

  it("rajaa paluuosoitteen sovelluksen omaan originiiin", () => {
    assert.equal(appOrigin("https://kuitti.example"), "https://kuitti.example")
    assert.throws(() => appOrigin("javascript:alert(1)"))
    const request = new Request("https://kuitti.example/api/checkout", {
      headers: { origin: "https://evil.example" },
    })
    assert.equal(isSameOrigin(request, "https://kuitti.example"), false)
    const same = new Request("https://kuitti.example/api/checkout", {
      headers: { origin: "https://kuitti.example" },
    })
    assert.equal(isSameOrigin(same, "https://kuitti.example"), true)
  })

  it("hyväksyy saman sivuston lomakkeen ilman originia", () => {
    const request = new Request("https://kuitti.example/auth/logout", {
      method: "POST",
      headers: { "sec-fetch-site": "same-origin" },
    })
    assert.equal(isTrustedBrowserMutation(request, "https://kuitti.example"), true)
    const cross = new Request("https://kuitti.example/auth/logout", {
      method: "POST",
      headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
    })
    assert.equal(isTrustedBrowserMutation(cross, "https://kuitti.example"), false)
  })
})

describe("Stripe-allekirjoitus", () => {
  it("hyväksyy oikean allekirjoituksen ja hylkää väärän", () => {
    const stripe = new Stripe("sk_test_placeholder")
    const payload = JSON.stringify({
      id: "evt_test",
      object: "event",
      api_version: "2026-10-28.endive",
      created: 1_700_000_000,
      type: "checkout.session.completed",
      data: { object: { id: "cs_test" } },
      livemode: false,
      pending_webhooks: 1,
      request: { id: null, idempotency_key: null },
    })
    const secret = "whsec_test_secret"
    const header = stripe.webhooks.generateTestHeaderString({ payload, secret })
    const event = stripe.webhooks.constructEvent(payload, header, secret)
    assert.equal(event.type, "checkout.session.completed")
    assert.throws(() => stripe.webhooks.constructEvent(payload, header, "whsec_other"))
  })
})

describe("pyyntöraja", () => {
  it("sulkee kolmannen pyynnön", () => {
    clearRateLimits()
    assert.equal(takeToken("user", 2, 1_000, 10), true)
    assert.equal(takeToken("user", 2, 1_000, 11), true)
    assert.equal(takeToken("user", 2, 1_000, 12), false)
    assert.equal(takeToken("user", 2, 1_000, 2_000), true)
  })
})

describe("supabase-asetukset", () => {
  it("ei pidä paikkamerkkiä käyttökelpoisena", () => {
    assert.equal(
      isSupabaseConfigured("https://your-project.supabase.co", "replace-with-anon-key"),
      false,
    )
    assert.equal(
      isSupabaseConfigured(
        "https://abcd.supabase.co",
        "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.payload.signature",
      ),
      true,
    )
  })
})
