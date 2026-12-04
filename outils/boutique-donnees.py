"""Extrait des JSON Decathlon (donnees/decathlon/*.json, fournis par le défi)
les champs utiles à la boutique, et écrit boutique-data.js.
Usage : python3 outils/boutique-donnees.py"""
import json, pathlib
R = pathlib.Path(__file__).resolve().parent.parent

def produit(fichier, ident):
    d = json.load(open(R / 'donnees/decathlon' / fichier, encoding='utf-8'))
    modeles = []
    for m in d['models']:
        skus = []
        for s in m['skus']:
            o = (s.get('channelOffers') or [{}])[0]
            skus.append({'taille': s['size'], 'prix': o.get('price') or s.get('price'),
                         'prixAvant': o.get('previousPrice'), 'finPromo': o.get('priceEnd'),
                         'enLigne': s['availableOnline'], 'magasins': len(s.get('availableInStores') or [])})
        modeles.append({'id': m['modelId'], 'couleur': m['colors'][0]['colorLabel'], 'hexa': m['colors'][0]['colorHexa'],
                        'enLigne': m['availableOnline'], 'composition': m.get('composition'),
                        'images': [i['url'] for i in m['medias']['images']['product']][:5], 'skus': skus})
    st = {}
    for v in d.get('structurationValues', []):
        st.setdefault(v['structurationTypeLabel'], []).append(v['structurationValueLabel'].strip())
    return {
        'id': ident, 'nom': d['webLabel'], 'marque': d['brandLabel'], 'nature': d['natureLabel'],
        'famille': d['parentProductNatureLabel'], 'groupe': d['productNatureGroupLevel1']['label'],
        'accroche': d['catchline'], 'pourQui': d['designedFor'],
        'atouts': [{'titre': b['productBenefitLabel'], 'texte': b['productBenefitValue']} for b in d['productBenefits']],
        'fonctions': [{'titre': f['functionalityTitle'], 'texte': f['functionalityValue']} for f in d['functionalities']],
        'caracteristiques': st, 'tests': d.get('labTests'), 'garantie': d.get('guarantee'),
        'entretien': d.get('maintenanceAdv'), 'rangement': d.get('storageAdv'), 'limite': d.get('usageRestriction'),
        'co2': d.get('climateImpactKgCO2e'), 'poids': d.get('communicationWeight'),
        'sports': [s['sportLabel'] for s in d['sports']], 'avis': d['reviews'],
        'notice': d.get('notice'), 'url': 'https://www.decathlon.fr/' + d['url'],
        'piecesUrl': 'https://www.decathlon.fr/' + d['models'][0]['sparePartsUrl'] if d['models'][0].get('sparePartsUrl') else None,
        'modeles': modeles,
    }

data = [produit('chaussettes.json', 'chaussettes-rs100'), produit('velo.json', 'gravel-grvl-af')]
out = '/* Généré par outils/boutique-donnees.py à partir des JSON Decathlon du défi. Ne pas modifier à la main. */\nwindow.BOUTIQUE = ' + json.dumps(data, ensure_ascii=False, indent=1) + ';\n'
(R / 'boutique-data.js').write_text(out, encoding='utf-8')
print('boutique-data.js', len(out), 'octets')
