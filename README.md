KuittiVelho 🧾✨

An open-source Finnish & Nordic receipt extraction and bookkeeping automation tool. KuittiVelho reads PDF, JPG, and PNG receipts, validates bookkeeping compliance (VAT breakdowns, merchant details, dates), and exports structured accounting datasets into clean ZIP archives, CSV/Excel summaries, and PDF reports.
🌐 Live Demo: kuittivelho.vercel.app

🎯 Why KuittiVelho? (Ecosystem Gap)

Generic OCR and receipt-parsing libraries often fail on Nordic receipts due to Finnish compound words, thermal receipt artifacts, and multi-tier Finnish VAT rates (25.5%, 14%, 10%). KuittiVelho bridges this gap by providing a dedicated extraction pipeline and validation schema tailored for Finnish and European bookkeeping workflows.

Key Features

• Multi-Format Receipt Parsing: Supports PDF documents as well as JPG/PNG photos of paper receipts.
• Bookkeeping Validation: Automatically checks for mandatory accounting fields, totals, and VAT breakdowns.
• Privacy-First Architecture: Receipts are processed cleanly without permanent raw image storage; users download a ready-to-use named archive and yhteenveto.csv summary.
• Full-Stack Ready: Built with Python, Next.js (TypeScript), Supabase, and Stripe integration.

🚀 Getting Started

1. Clone the repository:bash
git clone https://github.com
cd KuittiVelho
Käytä koodia harkiten.
2. Configure environment variables:
Copy .env.example to .env.local and fill in your API keys (set ADMIN_EMAIL to your own email address).
3. Set up Supabase:
	• Run supabase_schema.sql in your Supabase SQL Editor.
	• Enable Google and Azure OAuth providers with redirect URL NEXT_PUBLIC_URL + /auth/callback.
4. Configure Stripe (Optional for SaaS mode):
	• Create a recurring price in Stripe, set STRIPE_PRICE_ID, and point your webhook to /api/webhooks/stripe.
5. Run the development server:bash
npm install
npm run dev
Käytä koodia harkiten.

🤝 Contributing & License

Contributions, bug reports, and receipt format test cases are welcome! Feel free to open an Issue or submit a Pull Request.
This project is licensed under the MIT License — see the LICENSE file for details.
