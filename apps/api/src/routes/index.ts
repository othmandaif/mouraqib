import { Router } from 'express'
import authRouter from './auth'
import dossiersRouter from './dossiers'
import echeancesRouter from './echeances'
import alertesRouter from './alertes'
import abonnementsRouter from './abonnements'
import dashboardRouter from './dashboard'
import calendrierRouter from './calendrier'
import webhooksRouter from './webhooks'
import adminRouter from './admin'
import assistantRouter from './assistant'
import tribunauxRouter from './tribunaux'
import documentsRouter from './documents'
import clientsRouter from './clients'
import facturationRouter from './facturation'
import erreursClientRouter from './erreursClient'
import piecesRouter from './pieces'
import partagesRouter from './partages'
import suiviRouter from './suivi'
import agendaRouter from './agenda'
import suivisRouter from './suivis'
import liensRouter from './liens'
import notesRouter from './notes'
import rapportsRouter from './rapports'
import factureClientRouter from './factureClient'
import outilsRouter from './outils'
import parrainageRouter from './parrainage'
import annuaireRouter from './annuaire'
import commercialRouter from './commercial'
import { requireAuth, exigerDroit } from '../middleware/auth'

const router = Router()

router.use('/auth', authRouter)
router.use('/dossiers', dossiersRouter)
router.use('/dossiers', liensRouter)
router.use('/suivis', suivisRouter)
router.use('/echeances', echeancesRouter)
router.use('/alertes', alertesRouter)
router.use('/abonnements', abonnementsRouter)
router.use('/dashboard', dashboardRouter)
router.use('/calendrier', calendrierRouter)
router.use('/webhooks', webhooksRouter)
router.use('/admin', adminRouter)
router.use('/assistant', requireAuth, exigerDroit('IA'), assistantRouter)
router.use('/rapports', requireAuth, exigerDroit('IA'), rapportsRouter)
router.use('/tribunaux', tribunauxRouter)
router.use('/erreurs-client', erreursClientRouter)
router.use('/documents', requireAuth, exigerDroit('IA'), documentsRouter)
// Droits accordés par le responsable du cabinet
router.use('/clients', requireAuth, exigerDroit('CRM'), clientsRouter)
router.use('/facturation', requireAuth, exigerDroit('FACTURATION'), facturationRouter)
router.use('/pieces', piecesRouter)
router.use('/partages', partagesRouter)
router.use('/notes', notesRouter)
router.use('/parrainage', parrainageRouter)
router.use('/commercial', commercialRouter)
// Sans compte : page de suivi du client et agenda (adresses secrètes), outils gratuits du site
router.use('/suivi', suiviRouter)
router.use('/agenda', agendaRouter)
router.use('/facture-client', factureClientRouter)
router.use('/outils', outilsRouter)
router.use('/annuaire', annuaireRouter)

export default router