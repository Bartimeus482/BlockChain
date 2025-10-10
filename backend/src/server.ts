import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { databaseInitializer } from './config/database.init';
import { blockchainInitializer } from './config/blockchain.init';
import app from './app';
import { authRouter } from './routes/auth.route';
import { Wallet } from "ethers";
dotenv.config();

const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
  origin: process.env.CORS_ORIGIN || '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization', 'x-private-key']
}));

app.use(express.json({ limit: '10mb' }));
//app.use(express.urlencoded({ extended: true }));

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

// Routes business principales
app.use('/api/auth', authRouter);


// Route 404
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route non trouvée',
    path: req.path,
    timestamp: Date.now()
  });
});

// Fonction de démarrage du serveur
const startServer = async () => {
  try {
    console.log('\n' + '='.repeat(60));
    console.log('Démarrage de AfriTransfer API v2.0');
    console.log('='.repeat(60) + '\n');

    // const wallet = Wallet.createRandom();
    // console.log("Adresse :", wallet.address);
    // console.log("Clé privée (NE JAMAIS PARTAGER) :", wallet.privateKey);
    // if (wallet.mnemonic) {
    //   console.log("Mnemonic :", wallet.mnemonic.phrase);
    // } else {
    //   console.log("Mnemonic : non disponible");
    // }

    // 1. Initialiser la base de données
    await databaseInitializer.initialize();

    // 2. Initialiser le service blockchain
    await blockchainInitializer.initialize();

    // 3. Démarrer le serveur HTTP
    const server = app.listen(PORT, () => {
      console.log('\n' + '='.repeat(60));
      console.log('Serveur démarré avec succès');
      console.log('='.repeat(60));
      console.log(`Port: ${PORT}`);
      console.log(`URL locale: http://localhost:${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/health`);
      console.log(`API: http://localhost:${PORT}/api`);
      console.log('\nL\'API est prête à recevoir des requêtes');
      console.log('='.repeat(60) + '\n');
    });

    // Gestion de l'arrêt propre
    const gracefulShutdown = async (signal: string) => {
      console.log(`\n${signal} reçu, arrêt en cours...`);
      
      server.close(async (err) => {
        if (err) {
          console.error('Erreur lors de l\'arrêt du serveur:', err);
        } else {
          console.log('Serveur HTTP arrêté');
        }
        
        // Fermer les connexions
        try {
          await databaseInitializer.close();
        } catch (error) {
          console.error('Erreur lors de la fermeture de la DB:', error);
        }
        
        console.log('Arrêt propre terminé');
        process.exit(err ? 1 : 0);
      });

      setTimeout(() => {
        console.error('Arrêt forcé après timeout');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    return server;
  } catch (error) {
    console.error('Erreur lors du démarrage du serveur:', error);
    
    if (databaseInitializer.isConnected()) {
      await databaseInitializer.close();
    }
    
    process.exit(1);
  }
};

// Gestion des erreurs non capturées
process.on('unhandledRejection', (reason, promise) => {
  console.error('Rejet de promesse non géré:', promise, 'Raison:', reason);
});

process.on('uncaughtException', async (error) => {
  console.error('Exception non capturée:', error);
  if (databaseInitializer.isConnected()) {
    await databaseInitializer.close();
  }
  process.exit(1);
});

// Démarrer le serveur
if (require.main === module) {
  startServer();
}

export default app;
export { startServer };