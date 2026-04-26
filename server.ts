import express from "express";
import { createServer as createViteServer } from "vite";
import fs from "fs";
import path from "path";
import cors from "cors";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));

  // Allow iframe embedding from any site
  app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS, PUT, PATCH, DELETE");
    res.setHeader("Access-Control-Allow-Headers", "X-Requested-With,content-type");
    res.setHeader("X-Frame-Options", "ALLOWALL");
    res.setHeader("Content-Security-Policy", "frame-ancestors *;");
    next();
  });

  // API Route to update data files
  app.post("/api/update-constants", async (req, res) => {
    try {
      const { archetypes, journey } = req.body;

      if (!archetypes || !journey) {
        return res.status(400).json({ error: "Dati mancanti (archetypes o journey)" });
      }

      let updatedFilesCount = 0;

      // 1. Save Archetypes
      const archetypesBaseDir = path.join(process.cwd(), "src/data/archetypes");
      if (!fs.existsSync(archetypesBaseDir)) {
        fs.mkdirSync(archetypesBaseDir, { recursive: true });
      }

      const archetypeImports: string[] = [];
      archetypes.forEach((a: any) => {
        const filePath = path.join(archetypesBaseDir, `${a.id}.ts`);
        const content = `import { Archetype } from '../../../types';

export const ${a.id}: Archetype = ${JSON.stringify(a, null, 2)};
`;
        // Only write if different
        if (!fs.existsSync(filePath) || fs.readFileSync(filePath, 'utf-8') !== content) {
          fs.writeFileSync(filePath, content);
          updatedFilesCount++;
        }
        archetypeImports.push(`import { ${a.id} } from './archetypes/${a.id}';`);
      });

      // Update archetypes index only if needed
      const archetypesIndexPath = path.join(process.cwd(), "src/data/archetypes.ts");
      const archetypesIndexContent = `import { Archetype } from '../../types';
${archetypeImports.join('\n')}

export const ARCHETYPES: Archetype[] = [
  ${archetypes.map((a: any) => a.id).join(',\n  ')}
];
`;
      if (!fs.existsSync(archetypesIndexPath) || fs.readFileSync(archetypesIndexPath, 'utf-8') !== archetypesIndexContent) {
        fs.writeFileSync(archetypesIndexPath, archetypesIndexContent);
        updatedFilesCount++;
      }

      // 2. Save Journey
      const journeyBaseDir = path.join(process.cwd(), "src/data/journey");
      if (!fs.existsSync(journeyBaseDir)) {
        fs.mkdirSync(journeyBaseDir, { recursive: true });
      }

      const journeyImports: string[] = [];
      journey.forEach((j: any) => {
        const fileName = `step${j.step}`;
        const filePath = path.join(journeyBaseDir, `${fileName}.ts`);
        const content = `import { JourneyStage } from '../../../types';

export const ${fileName}: JourneyStage = ${JSON.stringify(j, null, 2)};
`;
        // Only write if different
        if (!fs.existsSync(filePath) || fs.readFileSync(filePath, 'utf-8') !== content) {
          fs.writeFileSync(filePath, content);
          updatedFilesCount++;
        }
        journeyImports.push(`import { ${fileName} } from './journey/${fileName}';`);
      });

      // Update journey index only if needed
      const journeyIndexPath = path.join(process.cwd(), "src/data/journey.ts");
      const journeyIndexContent = `import { JourneyStage } from '../../types';
${journeyImports.join('\n')}

export const JOURNEY: JourneyStage[] = [
  ${journey.map((j: any) => `step${j.step}`).join(',\n  ')}
];
`;
      if (!fs.existsSync(journeyIndexPath) || fs.readFileSync(journeyIndexPath, 'utf-8') !== journeyIndexContent) {
        fs.writeFileSync(journeyIndexPath, journeyIndexContent);
        updatedFilesCount++;
      }

      console.log(`Updated ${updatedFilesCount} files.`);
      res.json({ success: true, message: `Aggiornamento completato! File modificati: ${updatedFilesCount}.` });
    } catch (error) {
      console.error("Error updating constants:", error);
      res.status(500).json({ error: "Errore durante il salvataggio granulare dei dati" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.use((req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
