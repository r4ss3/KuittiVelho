# KuittiVelho

Suomenkielinen työkalu, joka lukee PDF-, JPG- ja PNG-kuitit, tarkistaa kirjanpitokelpoisuuden ja pakkaa nimetyn aineiston ZIP-tiedostoksi.

## Käyttöönotto

1. Kopioi `.env.example` tiedostoksi `.env.local` ja täytä avaimet. Laita `ADMIN_EMAIL`-kohtaan oma sähköpostisi.
2. Aja `supabase_schema.sql` Supabasen SQL-editorissa.
3. Salli Supabasessa Google- ja Azure-kirjautuminen. Redirect URL on `NEXT_PUBLIC_URL` + `/auth/callback`. OAuth-pyyntö käyttää vain oikeuksia `email` ja `profile`.
4. Luo Stripessä kuukausihinta 14,90 € ja aseta sen tunniste `STRIPE_PRICE_ID`-muuttujaan. Webhookin osoite on `/api/webhooks/stripe`.
5. Käynnistä sovellus komennolla `npm run dev`.

Kuitteja ei tallenneta tietokantaan. Selain tekee ZIP-paketin ja `yhteenveto.csv`-tiedoston. Kiintiötä, Pro-jäsenyyttä ja Stripe-tunnistetta päivittää vain palvelinavain.
