# Simpelfy Releases

Publieke distributie van de Simpelfy-apps voor Windows. Deze repository bevat **geen broncode**: alleen wat
gebruikers (via Simpelfy Hub) downloaden.

| Wat | Waar |
|---|---|
| Installers | [Releases](https://github.com/jappersleffers4/Simpelfy-Releases/releases), één release per product en versie (`clips-v1.2.0`, `hub-v1.0.0`, …) |
| Catalogus voor Simpelfy Hub | release [`catalog`](https://github.com/jappersleffers4/Simpelfy-Releases/releases/tag/catalog): `catalog.json` + `catalog.json.sig` |
| Kopie van de catalogus (geschiedenis) | [`catalog/`](catalog/) |
| Controle | [`tools/verify-catalog.mjs`](tools/verify-catalog.mjs), automatisch via GitHub Actions |

## Integriteit

Simpelfy Hub downloadt de catalogus en installers alleen via https, zonder account of token, en controleert:

1. de **Ed25519-handtekening** van `catalog.json` met deze publieke sleutel (ingebouwd in Simpelfy Hub):
   `kJZQZzz/d0FcxCel27KpT0K6e1VoZogNKV7fEe2WteE=`
2. per installer de **grootte** en **SHA-256** uit de catalogus;
3. de **versie-informatie** van de installer (productnaam en versie);
4. na installatie de geïnstalleerde versie.

Een bestand dat een controle niet haalt, wordt nooit uitgevoerd.

Kanalen: `stable` (standaard) en `beta` (alleen voor wie Beta kiest). Een stable-release is nooit een pre-release.
