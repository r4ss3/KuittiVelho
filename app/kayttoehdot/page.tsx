import { LegalDocument } from "@/components/legal-document"

export const metadata = {
  title: "Käyttöehdot",
  description: "KuittiVelhon käyttöehdot: kokeilujakso, tilaukset, tarkastusvastuu ja Suomen laki.",
}

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Laki"
      title="Käyttöehdot"
      updated="15.11.2026"
      intro="Nämä ehdot koskevat KuittiVelho-palvelun käyttöä. Käyttämällä palvelua hyväksyt ehdot. Jos et hyväksy niitä, älä luo tiliä äläkä käsittele kuitteja palvelussa."
      sections={[
        {
          title: "Yleistä ja palvelun kuvaus",
          paragraphs: [
            "KuittiVelho on selaimessa toimiva palvelu, jolla suomalainen yrittäjä tai kirjanpitäjä nimeää kuitteja ja laskuja sekä kokoaa ZIP-paketin ja Excel-tositeluettelon (yhteenveto.xlsx). Palvelu on tarkoitettu kirjanpitoaineiston valmisteluun, ei virallisen kirjanpidon laatimiseen.",
            "Palvelun tuottaa KuittiVelho (Y-tunnus 0000000-0). Yhteydenotot: tuki@kuittivelho.fi. Ehtoja voidaan päivittää. Olennaisesta muutoksesta kerrotaan palvelussa tai sähköpostilla ennen kuin muutos tulee voimaan.",
          ],
        },
        {
          title: "Rekisteröityminen ja 7 päivän maksuton kokeilujakso",
          paragraphs: [
            "Tili luodaan sähköpostiosoitteella ja salasanalla tai Google- tai Microsoft-kirjautumisella. Käyttäjä vastaa siitä, että tunnukset pysyvät hänen hallussaan ja että tiliin annetut tiedot ovat oikein.",
            "Uusi käyttäjä saa tilin luontihetkestä seitsemän päivän maksuttoman kokeilun. Kokeilun aikana voi käsitellä enintään 30 kuittia, eikä maksukorttia kysytä. Kun seitsemän päivää on kulunut tai 30 kuittia on käytetty, käsittely jatkuu vain maksullisella paketilla.",
          ],
        },
        {
          title: "Maksulliset tilauspaketit, laskutus ja irtisanominen",
          paragraphs: [
            "Maksulliset paketit ovat Pienyrittäjä 2,95 € / kk (200 kuittia kuukaudessa), Yrittäjä 4,95 € / kk (500 kuittia kuukaudessa) ja Pro 7,95 € / kk (rajaton määrä kuitteja). Kuukausikiintiö nollautuu kalenterikuun vaihtuessa. Pakettia voi vaihtaa milloin tahansa.",
            "Maksu veloitetaan Stripen kassalla kuukausittain, kunnes tilaus irtisanotaan. Irtisanominen lopettaa uusiutumisen kuluvan laskutuskauden lopussa. Jo maksettua kautta ei palauteta, ellei pakottava kuluttajansuoja sitä edellytä. Maksun viivästyessä käyttöoikeus voidaan keskeyttää, kunnes maksu on kunnossa.",
          ],
        },
        {
          title: "Tekoälytunnistus ja käyttäjän tarkastusvastuu",
          paragraphs: [
            "Palvelu lukee kuitista tai laskusta ehdotuksen päivämäärästä, toimittajasta, selitteestä, kululajista, verottomasta hinnasta, ALV-kannasta, ALV-erästä ja loppusummasta. Se myös nimeää tiedoston ja kokoaa tositeluettelon.",
            "Ehdotukset voivat olla puutteellisia tai virheellisiä. Käyttäjän on tarkastettava jokainen tosite ja taulukon luvut ennen kuin aineisto toimitetaan kirjanpitoon tai viranomaiselle. KuittiVelho ei ole kirjanpitotoimisto. Yrittäjä vastaa kirjanpitolain mukaan kirjanpidon lopullisesta oikeellisuudesta.",
          ],
        },
        {
          title: "Immateriaalioikeudet ja vastuunrajoitus",
          paragraphs: [
            "Palvelun ohjelmisto, ulkoasu ja KuittiVelho-nimi kuuluvat palvelun tuottajalle. Käyttäjä säilyttää oikeudet omiin kuitteihinsa, laskuihinsa ja niistä muodostamaansa aineistoon. Käyttäjä saa käyttää palvelua oman liiketoimintansa kirjanpitoaineiston valmisteluun.",
            "Palvelu tarjotaan sen hetkisessä muodossaan. Emme vastaa välillisistä vahingoista, saamatta jääneestä tulosta tai kirjanpidon virheestä, joka johtuu tarkistamattomasta aineistosta tai palvelun keskeytyksestä. Vastuu rajoittuu siihen, mitä pakottava laki sallii, ja enintään niihin palkkioihin, jotka käyttäjä on maksanut palvelusta vahinkoa edeltäneiden 12 kuukauden aikana.",
          ],
        },
        {
          title: "Sovellettava laki",
          paragraphs: [
            "Näihin ehtoihin sovelletaan Suomen lakia. Erimielisyys pyritään ensin ratkaisemaan neuvottelemalla osoitteessa tuki@kuittivelho.fi. Kuluttaja-asiakas voi saattaa riidan Kuluttajariitalautakunnan käsiteltäväksi. Yrityskäyttäjän osalta toimivaltainen tuomioistuin on vastaajan kotipaikan käräjäoikeus Suomessa.",
          ],
        },
      ]}
    />
  )
}
