#!/usr/bin/env bash
# Asks for each sponsor key (hidden input) and writes .env.local. Keys never leave this machine.
cd "$(dirname "$0")/.."
read -rsp "Scrape.do token: " SCRAPEDO; echo
read -rsp "Wiro API key: " WIROKEY; echo
read -rsp "Wiro API secret (Enter if none): " WIROSECRET; echo
read -rsp "fal key: " FALKEY; echo
cat > .env.local <<ENV
SCRAPEDO_TOKEN=$SCRAPEDO
WIRO_API_KEY=$WIROKEY
WIRO_API_SECRET=$WIROSECRET
FAL_KEY=$FALKEY
WIRO_MODEL=openai/gpt-5-6-luna
TEAM_BYPASS_TOKEN=hazirz-sahne-2026
ENV
echo "Saved .env.local: Scrape.do ${#SCRAPEDO} chars, Wiro key ${#WIROKEY} chars, Wiro secret ${#WIROSECRET} chars, fal ${#FALKEY} chars."
