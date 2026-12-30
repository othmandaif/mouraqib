"""Modèles Excel de l'import des dossiers (public/modeles). Usage : python3 modeles-import.py tribunaux.json
tribunaux.json : [["nom français", "nom arabe"], ...], tiré de apps/api/src/services/juridictions/mahakim.json et de nomFrancais()."""
import json, sys
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

SORTIE = Path(__file__).resolve().parent.parent / 'public' / 'modeles'
TRIBUNAUX = json.load(open(sys.argv[1], encoding='utf-8'))
T = {
  'fr': dict(rtl=False, feuilles=['Dossiers', 'Mode d’emploi', 'Tribunaux'],
    titres=['Numéro du dossier', 'Tribunal', 'Demandeur', 'Défendeur', 'Client', 'Téléphone du client', 'Qualité du client', 'Objet'],
    roles=['Demandeur', 'Défendeur'],
    exemple=['2024/1201/345', 'Tribunal de première instance de Rabat', 'Ahmed Exemple', 'Société Exemple', 'Ahmed Exemple', '0600000000', 'Demandeur', 'Paiement d’une dette'],
    aide=['Une ligne par dossier, dans la feuille « Dossiers ».',
      'Seuls le numéro et le tribunal sont obligatoires. Le reste est facultatif.',
      'Numéro : année/code/numéro, comme sur mahakim.ma. Le code a toujours 4 chiffres.',
      'Tribunal : choisissez dans la liste, ou écrivez-le à votre façon (« TPI Rabat »).',
      'Qualité du client : Demandeur ou Défendeur. Elle sert à savoir quels délais sont les vôtres.',
      'Les fautes d’écriture sont corrigées à l’import et vous vérifiez avant l’ajout. Un chiffre manquant dans un numéro ne peut pas être deviné.',
      'Ensuite, dans MalafiPro : Dossiers › Importer depuis Excel › Choisir le tableau.']),
  'ar': dict(rtl=True, feuilles=['الملفات', 'طريقة الاستعمال', 'المحاكم'],
    titres=['رقم الملف', 'المحكمة', 'المدعي', 'المدعى عليه', 'الموكل', 'هاتف الموكل', 'صفة الموكل', 'الموضوع'],
    roles=['مدعٍ', 'مدعى عليه'],
    exemple=['2024/1201/345', 'المحكمة الابتدائية بالرباط', 'أحمد مثال', 'شركة مثال', 'أحمد مثال', '0600000000', 'مدعٍ', 'أداء دين'],
    aide=['سطر واحد لكل ملف في ورقة «الملفات».',
      'رقم الملف والمحكمة فقط إلزاميان، والباقي اختياري.',
      'الرقم: السنة/الرمز/الرقم كما في بوابة محاكم. الرمز دائماً من 4 أرقام.',
      'المحكمة: اختاروها من القائمة أو اكتبوها بطريقتكم («ابتدائية الرباط»).',
      'صفة الموكل: مدعٍ أو مدعى عليه، وهي التي تحدد الآجال التي عليكم.',
      'تُصحَّح أخطاء الكتابة عند الاستيراد وتراجعون النتيجة قبل الإضافة. لا يمكن تخمين رقم ناقص.',
      'بعد ذلك في ملفاتي: الملفات › استيراد من Excel › اختيار الجدول.']),
}
VERT, BLANC = PatternFill('solid', fgColor='0E5A4E'), Font(bold=True, color='FFFFFF')
LARGEURS = [20, 46, 28, 28, 28, 22, 20, 36]

for langue, t in T.items():
  wb = Workbook()
  ws, aide, liste = wb.active, wb.create_sheet(t['feuilles'][1]), wb.create_sheet(t['feuilles'][2])
  ws.title = t['feuilles'][0]
  noms = sorted({fr if langue == 'fr' else ar for fr, ar in TRIBUNAUX})
  for f in (ws, aide, liste): f.sheet_view.rightToLeft = t['rtl']

  def entete(feuille, ligne):
    for i, titre in enumerate(t['titres'], 1):
      c = feuille.cell(ligne, i, titre); c.fill, c.font = VERT, BLANC
      c.alignment = Alignment(horizontal='center', vertical='center')
      feuille.column_dimensions[get_column_letter(i)].width = LARGEURS[i - 1]
    feuille.row_dimensions[ligne].height = 26
  entete(ws, 1)
  ws.freeze_panes = 'A2'
  for col in 'AF': ws.column_dimensions[col].number_format = '@'  # texte : Excel ne transforme ni le numéro en date, ni le 0 du téléphone

  for i, nom in enumerate(noms, 1): liste.cell(i, 1, nom)
  liste.column_dimensions['A'].width = 60
  # Listes proposées, jamais imposées : une écriture libre reste possible
  for plage, formule in (('B2:B2001', f"'{t['feuilles'][2]}'!$A$1:$A${len(noms)}"), ('G2:G2001', '"' + ','.join(t['roles']) + '"')):
    v = DataValidation(type='list', formula1=formule, allow_blank=True, showErrorMessage=False); ws.add_data_validation(v); v.add(plage)

  entete(aide, 1)
  for i, v in enumerate(t['exemple'], 1): aide.cell(2, i, v).number_format = '@'
  aide.cell(4, 1, t['feuilles'][1]).font = Font(bold=True, size=13)
  for i, phrase in enumerate(t['aide']): aide.cell(5 + i, 1, f'{i + 1}. {phrase}')
  wb.save(SORTIE / f'malafipro-dossiers-{langue}.xlsx')
