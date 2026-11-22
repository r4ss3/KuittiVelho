import { LegalDocument } from "@/components/legal-document"

export const metadata = {
  title: "Käyttöehdot",
  description: "KuittiVelhon käyttöehdot: kokeilujakso, tilaukset, palautukset, tarkastusvastuu ja Suomen laki.",
}

export default function TermsPage() {
  return (
    <LegalDocument
      eyebrow="Laki"
      title="Käyttöehdot"
      updated="22.11.2026"
      intro="Nämä ehdot koskevat KuittiVelho-palvelun käyttöä. Tiliä luotaessa käyttäjä hyväksyy ehdot ja tietosuojaselosteen. Jos et hyväksy niitä, älä luo tiliä äläkä käsittele kuitteja palvelussa."
      sections={[
        {
          title: "Palvelu, ikä ja käyttöoikeus",
          paragraphs: [
            "KuittiVelho on selaimessa toimiva palvelu, jolla suomalainen yrittäjä tai kirjanpitäjä valmistelee kuiteista ja laskuista ZIP-paketin ja Excel-tositeluettelon (yhteenveto.xlsx). Palvelu on tarkoitettu kirjanpitoaineiston valmisteluun, ei virallisen kirjanpidon laatimiseen.",
            "Palvelu on tarkoitettu yrityksille, elinkeinonharjoittajille ja vähintään 18-vuotiaille käyttäjille. Alaikäinen saa käyttää palvelua vain huoltajan tai yrityksen valtuutuksella. Käyttäjä vastaa siitä, että hänellä on oikeus käsitellä palveluun lataamiaan kuitteja.",
            "Palvelun tuottaa KuittiVelho (Y-tunnus 0000000-0). Yhteydenotot: tuki@kuittivelho.fi. Ehtoja voidaan päivittää. Olennaisesta muutoksesta kerrotaan palvelussa tai sähköpostilla ennen kuin muutos tulee voimaan.",
          ],
        },
        {
          title: "Kuluttaja ja yrityskäyttäjä",
          paragraphs: [
            "Kun palvelun ostaa elinkeinonharjoittaja liiketoimintansa käyttöön, sopimus on yrityssopimus. Kun ostaja on kuluttaja, sovelletaan pakottavaa kuluttajansuojaa siltä osin kuin se ei ole syrjäytettävissä.",
            "Tili luodaan sähköpostiosoitteella ja salasanalla tai Google-kirjautumisella. Käyttäjä vastaa siitä, että tunnukset pysyvät hänen hallussaan ja että tiliin annetut tiedot ovat oikein.",
          ],
        },
        {
          title: "Maksuton kokeilu ja hinnat",
          paragraphs: [
            "Uusi käyttäjä saa tilin luontihetkestä seitsemän päivän maksuttoman kokeilun. Kokeilun aikana voi käsitellä enintään 30 kuittia, eikä maksukorttia kysytä. Kun seitsemän päivää on kulunut tai 30 kuittia on käytetty, käsittely jatkuu vain maksullisella paketilla.",
            "Kuukausipaketit ovat Pienyrittäjä 2,95 € / kk (200 kuittia), Yrittäjä 4,95 € / kk (500 kuittia) ja Pro 7,95 € / kk (rajaton määrä kuitteja). Yrityslisenssi on 149 €:n kertamaksu laskulla. Se ei uusiudu, eikä sitä veloiteta kokeilun aikana. Kuukausikiintiö nollautuu kalenterikuun vaihtuessa.",
            "Kuluttajakaupassa ilmoitettu hinta sisältää arvonlisäveron. Yrityslaskulla vero eritellään laskulle. Palvelussa ei ole erillistä kappale-, avaus- tai piilomaksua. Kuukausitilaus veloitetaan Stripen kassalla, kunnes se peruutetaan.",
          ],
        },
        {
          title: "Palautukset, peruutukset ja irtisanominen",
          paragraphs: [
            "Kuluttajalla on lähtökohtaisesti 14 päivän peruutusoikeus etämyynnissä. Oikeus voi päättyä digitaalisessa palvelussa, jos kuluttaja on ennen ostoa nimenomaisesti pyytänyt palvelun aloittamista heti ja hyväksynyt, että peruutusoikeus lakkaa, kun palvelun toimittaminen on alkanut. Kokeilujakso ei velvoita ostamaan.",
            "Kuukausitilauksen voi irtisanoa kirjoittamalla osoitteeseen tuki@kuittivelho.fi tai Stripen asiakasportaalin kautta, jos portaalilinkki on toimitettu. Irtisanominen lopettaa uusiutumisen kuluvan laskutuskauden lopussa. Jo maksettua kautta ei palauteta, ellei pakottava kuluttajansuoja sitä edellytä.",
            "Yrityslisenssin laskupyynnön voi perua ennen laskun lähettämistä viestillä osoitteeseen tuki@kuittivelho.fi. Laskun maksamisen ja lisenssin aktivoinnin jälkeen kyseessä on yritykselle toimitettu kertapalvelu. Sitä ei palauteta, ellei pakottava laki sitä edellytä. Maksun viivästyessä käyttöoikeus voidaan keskeyttää, kunnes maksu on kunnossa.",
          ],
        },
        {
          title: "Tekoäly ja tarkastusvastuu",
          paragraphs: [
            "Palvelu lukee kuitista tai laskusta ehdotuksen päivämäärästä, toimittajasta, selitteestä, kululajista, verottomasta hinnasta, ALV-kannasta, ALV-erästä ja loppusummasta. Se myös nimeää tiedoston ja kokoaa tositeluettelon.",
            "Ehdotukset voivat olla puutteellisia tai virheellisiä. Käyttäjän on tarkastettava jokainen tosite ja taulukon luvut ennen kuin aineisto toimitetaan kirjanpitoon tai viranomaiselle. KuittiVelho ei ole kirjanpitotoimisto eikä takaa, että ehdotus on virheetön. Yrittäjä vastaa kirjanpitolain mukaan kirjanpidon lopullisesta oikeellisuudesta.",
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
