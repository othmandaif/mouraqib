# Modèles WhatsApp à créer dans Meta (WhatsApp Manager › Modèles de messages)

Meta refuse les messages en texte libre envoyés à l'initiative de l'app (hors fenêtre de 24 h).
Créez ces modèles (langue **Arabe – ar**), attendez l'approbation, puis renseignez leurs noms
dans les variables d'environnement de l'API. Les `{{n}}` sont remplis automatiquement.
Aucun modèle ne contient le nom des parties.

| Variable d'environnement | Nom conseillé | Catégorie | Texte du modèle |
|---|---|---|---|
| `WA_TPL_DELAI` | `malafipro_delai` | Utilité | `*آخر أجل {{1}}*` ↵ `{{2}} · ملف {{3}}` ↵ `آخر يوم: {{4}}` — bouton lien « عرض الأجل » → `https://app.malafipro.ma/echeances` |
| `WA_TPL_DIGEST` | `malafipro_resume` | Utilité | `*مستجدات ملفاتكم · {{1}}*` ↵ `{{2}}` ↵ `{{3}}` — bouton lien → `https://app.malafipro.ma/alertes` |
| `WA_TPL_CODE` | `malafipro_code` | Authentification | modèle Meta « code de vérification » avec bouton « نسخ الرمز » (le code est `{{1}}`) |

Facultatif : `WA_TPL_LANGUE` (défaut `ar`).

Exemples de valeurs envoyées :
- `{{1}}` délai : « بعد يومين », `{{2}}` « أجل الاستئناف - 30 يوماً », `{{3}}` « …/1801/77 », `{{4}}` « الأربعاء 21/10 ».
- Nouveautés (tous les événements en un message) : `{{1}}` « الإثنين 19/10 », `{{2}}` « أجل واحد · حكم واحد », `{{3}}` « اليوم: جلسة واحدة ».
