# 📚 Guide : Création de Services avec Hiérarchie

## 🎯 Comment créer un service parent

### Concept de Hiérarchie

Un **service parent** est un service qui contient d'autres services (services enfants). Cela permet d'organiser les services en structure hiérarchique.

**Exemple de hiérarchie :**
```
Ministère (National)
  └── Direction Générale (Service)
      ├── Service des Ressources Humaines (Service)
      ├── Service Financier (Service)
      └── Service Technique (Service)
          └── Cellule Informatique (Service)
```

## 📋 Étapes pour créer un service avec parent

### Étape 1 : Créer le service parent d'abord

1. Cliquez sur **"+ Nouveau Service"**
2. Remplissez le formulaire :
   - **Nom** : Ex. "Direction Générale"
   - **Type** : Sélectionnez le type approprié (National, Province, Commune, Service)
   - **Service parent** : Laissez vide (ou sélectionnez un parent si ce service a lui-même un parent)
3. Cliquez sur **"Créer"**

### Étape 2 : Créer les services enfants

1. Cliquez sur **"+ Nouveau Service"**
2. Remplissez le formulaire :
   - **Nom** : Ex. "Service des Ressources Humaines"
   - **Type** : Sélectionnez "Service"
   - **Service parent** : **Sélectionnez le service parent** créé à l'étape 1 (ex. "Direction Générale")
3. Cliquez sur **"Créer"**

## 🔄 Exemple Pratique

### Scénario : Créer une structure hiérarchique

**1. Créer le niveau supérieur (Ministère)**
- Nom : "Ministère de l'Intérieur"
- Type : "National"
- Service parent : Aucun (laissez vide)

**2. Créer une Direction**
- Nom : "Direction Générale"
- Type : "Service"
- Service parent : "Ministère de l'Intérieur"

**3. Créer des Services sous la Direction**
- Nom : "Service des Ressources Humaines"
- Type : "Service"
- Service parent : "Direction Générale"

- Nom : "Service Financier"
- Type : "Service"
- Service parent : "Direction Générale"

**4. Créer un sous-service**
- Nom : "Cellule Paie"
- Type : "Service"
- Service parent : "Service des Ressources Humaines"

## ⚠️ Règles Importantes

1. **Ordre de création** : Créez toujours le service parent **avant** les services enfants
2. **Pas de références circulaires** : Un service ne peut pas être son propre parent
3. **Type cohérent** : Le type du service enfant doit être logique par rapport au parent
   - Exemple : Un "Service" peut avoir un parent "National" ou "Service"
   - Un "National" ne devrait généralement pas avoir de parent

## 💡 Astuces

### Visualiser la hiérarchie

Dans le tableau des services, la colonne **"Service parent"** affiche le nom du service parent. Si vous voyez "-", cela signifie que le service n'a pas de parent (c'est un service de niveau supérieur).

### Modifier un service parent

1. Cliquez sur l'icône **✏️ (modifier)** à côté du service
2. Dans le formulaire, modifiez le champ **"Service parent"**
3. Sélectionnez un nouveau parent ou laissez vide pour enlever le parent
4. Cliquez sur **"Mettre à jour"**

### Supprimer un service parent

⚠️ **Attention** : Si vous supprimez un service parent, les services enfants deviendront orphelins (ils n'auront plus de parent). Assurez-vous de :
- Soit réassigner les services enfants à un autre parent
- Soit supprimer d'abord tous les services enfants

## 🎯 Cas d'Usage Courants

### Structure Ministérielle

```
Ministère (National)
├── Cabinet (Service)
│   ├── Directeur de Cabinet (Service)
│   └── Secrétariat (Service)
├── Direction Générale (Service)
│   ├── Service RH (Service)
│   ├── Service Financier (Service)
│   └── Service Technique (Service)
└── Direction Provinciale (Province)
    └── Service Local (Service)
```

### Structure par Province

```
Province de Kinshasa (Province)
├── Commune de Lingwala (Commune)
│   └── Service Municipal (Service)
└── Commune de Gombe (Commune)
    └── Service Municipal (Service)
```

## ❓ Questions Fréquentes

**Q : Puis-je créer un service sans parent ?**
R : Oui, c'est même recommandé pour les services de niveau supérieur (Ministère, Direction principale).

**Q : Combien de niveaux de hiérarchie puis-je créer ?**
R : Il n'y a pas de limite technique, mais gardez une structure logique (3-4 niveaux maximum recommandé).

**Q : Puis-je changer le parent d'un service après création ?**
R : Oui, modifiez le service et changez le champ "Service parent".

**Q : Que se passe-t-il si je supprime un service parent ?**
R : Les services enfants deviendront orphelins (parent_id = null). Ils resteront dans la base mais n'auront plus de parent.

