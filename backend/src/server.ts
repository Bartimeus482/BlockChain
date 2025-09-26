import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { BlockchainService } from './services/BlockchainService.ts';
import { authRouter } from './middleware/middleware';
import app from './app';


dotenv.config();

const PORT = process.env.PORT || 3001;


// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-private-key']
}));

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Middleware de logging
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  const ip = req.ip || req.connection.remoteAddress;
  console.log(`[${timestamp}] ${req.method} ${req.path} - IP: ${ip}`);
  next();
});

// Middleware de gestion des erreurs de parsing JSON
app.use((error: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error instanceof SyntaxError && 'body' in error) {
    return res.status(400).json({
      success: false,
      error: 'JSON invalide dans le body de la requête',
      timestamp: Date.now()
    });
  }
  next();
});

// Initialiser le service blockchain
let blockchain: BlockchainService;

try {
  blockchain = new BlockchainService(
    process.env.NETWORK || 'localhost',
    process.env.DEFAULT_PRIVATE_KEY
  );
  console.log('✅ Service blockchain initialisé');
} catch (error) {
  console.error('❌ Échec d\'initialisation du service blockchain:', error);
  process.exit(1);
}

// Routes business principales
app.use('/auth', authRouter);

// Route pour tester la connectivité blockchain
app.get('/blockchain/status', async (req, res) => {
  try {
    const isConnected = await blockchain.isConnected();
    const signerAddress = blockchain.getSignerAddress();
    
    res.json({
      success: true,
      data: {
        connected: isConnected,
        network: process.env.NETWORK || 'localhost',
        signerAddress: signerAddress || 'Aucun signer configuré',
        timestamp: Date.now()
      }
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message,
      timestamp: Date.now()
    });
  }
});

// Middleware de gestion d'erreurs globales
app.use((error: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(`[ERROR] ${req.method} ${req.path}:`, error.stack || error.message);
  
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' 
      ? 'Erreur interne du serveur' 
      : error.message,
    timestamp: Date.now(),
    ...(process.env.NODE_ENV !== 'production' && { 
      stack: error.stack 
    })
  });
});



// Fonction de démarrage du serveur
const startServer = async () => {
  try {
    // Vérifier la connexion blockchain au démarrage
    const isConnected = await blockchain.isConnected();
    if (!isConnected) {
      console.warn('⚠️ Attention: Connexion blockchain indisponible au démarrage');
    } else {
      console.log('🟢 Connexion blockchain confirmée');
    }

    const server = app.listen(PORT, () => {
      console.log(`\n🚀 AfriTransfer API v2.0 démarrée`);
      console.log(`📍 Port: ${PORT}`);
      console.log(`🌐 URL locale: http://localhost:${PORT}`);
      console.log(`📚 Documentation: http://localhost:${PORT}`);
      console.log(`💚 Santé: http://localhost:${PORT}/health`);
      console.log(`🔗 Blockchain: ${process.env.NETWORK || 'localhost'}`);
      
      if (blockchain.getSignerAddress()) {
        console.log(`🔑 Signer: ${blockchain.getSignerAddress()}`);
      } else {
        console.log(`🔑 Signer: Non configuré (fournissez x-private-key dans les requêtes)`);
      }
      
      console.log('\n✨ L\'API est prête à recevoir des requêtes!');
    });

    // Gestion de l'arrêt propre
    const gracefulShutdown = (signal: string) => {
      console.log(`\n${signal} reçu, arrêt en cours...`);
      
      server.close((err) => {
        if (err) {
          console.error('Erreur lors de l\'arrêt du serveur:', err);
          process.exit(1);
        }
        
        console.log('✅ Serveur arrêté proprement');
        process.exit(0);
      });

      // Forcer l'arrêt après 10 secondes
      setTimeout(() => {
        console.error('⚠️ Arrêt forcé après timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    return server;
  } catch (error) {
    console.error('❌ Erreur lors du démarrage du serveur:', error);
    process.exit(1);
  }
};

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('Rejet de promesse non géré:', promise, 'Raison:', reason);
  // Ne pas arrêter le processus, juste logger
});

process.on('uncaughtException', (error) => {
  console.error('Exception non capturée:', error);
  process.exit(1);
});

// Démarrer le serveur si ce fichier est exécuté directement
if (require.main === module) {
  startServer();
}

export default app;
export { startServer };