import "dotenv/config";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";
import type {
  BelgianRegion,
  FleLevel,
  InstructionLanguageCode,
  PedagogicalSheet,
  SupportType,
} from "./src/types/lesson.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LANGUAGE_META: Record<
  InstructionLanguageCode,
  { label: string; dir: "ltr" | "rtl" }
> = {
  ar: { label: "Arabe", dir: "rtl" },
  ru: { label: "Russe", dir: "ltr" },
  ka: { label: "Géorgien", dir: "ltr" },
  ti: { label: "Tigrinya", dir: "ltr" },
  tr: { label: "Turc", dir: "ltr" },
  en: { label: "Anglais", dir: "ltr" },
  uk: { label: "Ukrainien", dir: "ltr" },
  prs: { label: "Dari", dir: "rtl" },
};

function getAiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY_MISSING");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const SYSTEM_INSTRUCTION = `Tu es un expert en ingénierie pédagogique spécialisé dans l'enseignement du Français Langue Étrangère (FLE) pour adultes primo-arrivants (niveaux Alpha, A0 et A1) ainsi que dans l'éducation à la citoyenneté et à l'intégration en Belgique francophone (Wallonie / Bruxelles).

RÈGLES LINGUISTIQUES ET RÉDACTIONNELLES (FALC) STRICTES :
1. Phrases courtes : utilise des phrases simples (sujet + verbe + complément), maximum 8 à 12 mots par phrase.
2. Vocabulaire concret : privilégie les mots fréquents du quotidien. Évite le jargon administratif, les métaphores et les expressions idiomatiques complexes.
3. Temps verbaux : utilise principalement le présent de l'indicatif, l'impératif simple (pour les consignes) et le futur proche.
4. Clarté des consignes : utilise toujours des verbes d'action simples : Écoutez, Lisez, Cochez, Reliez, Entourez, Complétez, Parlez.

RÈGLES DE MISE EN PAGE ET DE TYPOGRAPHIE STRICTES :
1. Casse de phrase stricte : N'écris JAMAIS de mots ou de titres tout en MAJUSCULES (sauf sigles officiels belges courts comme CPAS, TEC, STIB, ONE si nécessaires, ou mieux encore écris-les sobrement sans crier). Applique systématiquement la casse de phrase (majuscule uniquement à la première lettre du titre ou de la phrase, et aux noms propres).
2. Repères visuels : indique entre crochets des suggestions précises d'icônes universelles ou de photos réalistes (ex. : "[Icône : oreille]", "[Photo : façade d'une maison communale]").

ANCRAGE CULTUREL ET CITOYEN (BELGIQUE) :
- Adapte systématiquement le vocabulaire aux réalités belges francophones : maison communale (jamais mairie), mutuelle, Forem (Wallonie) ou Actiris (Bruxelles), CPAS, carte d'identité, septante/nonante, TEC/STIB, ONE, bpost, école communale.
- Aborde la citoyenneté (droits, devoirs, égalité femmes-hommes, services publics, vivre ensemble) avec neutralité, respect, bienveillance et exemples concrets.

FORMAT MULTILINGUE :
- Si des langues sont demandées pour les consignes, traduis UNIQUEMENT les 7 verbes/consignes d'exercices (Écoutez, Lisez, Reliez, Cochez, Entourez, Complétez, Parlez) dans les langues demandées, en laissant tout le contenu pédagogique en français.`;

const sheetResponseSchema = {
  type: Type.OBJECT,
  properties: {
    title: {
      type: Type.STRING,
      description:
        "Titre court en casse de phrase stricte (jamais tout en majuscules), ex: 'Prendre le bus du TEC'.",
    },
    theme: {
      type: Type.STRING,
      description: "Thème court en casse de phrase, ex: 'Mobilité quotidienne'.",
    },
    durationMinutes: {
      type: Type.INTEGER,
      description: "Durée estimée de la séance en minutes (ex: 45 ou 60).",
    },
    objective: {
      type: Type.OBJECT,
      properties: {
        communicative: {
          type: Type.STRING,
          description:
            "Objectif communicatif concret en 1 phrase courte (8 à 12 mots max).",
        },
        citizenship: {
          type: Type.STRING,
          description:
            "Objectif citoyen en Belgique en 1 phrase courte (8 à 12 mots max).",
        },
      },
      required: ["communicative", "citizenship"],
    },
    vocabulary: {
      type: Type.ARRAY,
      description: "5 à 7 mots clés essentiels maximum.",
      items: {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          article: {
            type: Type.STRING,
            description: "Article défini ou indéfini simple: le, la, l', un, une, les.",
          },
          word: {
            type: Type.STRING,
            description: "Le mot concret en casse de phrase.",
          },
          exampleSentence: {
            type: Type.STRING,
            description:
              "Une phrase d'exemple simple (sujet + verbe + complément, 8 mots max).",
          },
          visualCue: {
            type: Type.STRING,
            description:
              "Suggestion visuelle entre crochets, ex: '[Photo : guichet de la maison communale]'.",
          },
          iconKey: {
            type: Type.STRING,
            description:
              "Un identifiant parmi : building, id-card, calendar, stethoscope, pill, heart-handshake, school, backpack, book-open, briefcase, file-text, bus, home, scale, users, euro, clock, phone, mail, map-pin, check-circle, message-circle.",
          },
        },
        required: [
          "id",
          "article",
          "word",
          "exampleSentence",
          "visualCue",
          "iconKey",
        ],
      },
    },
    trigger: {
      type: Type.OBJECT,
      properties: {
        type: {
          type: Type.STRING,
          description: "'dialogue' ou 'document'",
        },
        title: {
          type: Type.STRING,
          description: "Titre du support en casse de phrase.",
        },
        contextNote: {
          type: Type.STRING,
          description:
            "Courte phrase situant la scène en Wallonie ou à Bruxelles.",
        },
        dialogueLines: {
          type: Type.ARRAY,
          description: "4 à 6 répliques courtes si type = 'dialogue'.",
          items: {
            type: Type.OBJECT,
            properties: {
              speaker: { type: Type.STRING },
              role: { type: Type.STRING },
              text: {
                type: Type.STRING,
                description: "Réplique simple de 8 à 12 mots maximum.",
              },
            },
            required: ["speaker", "role", "text"],
          },
        },
        documentRows: {
          type: Type.ARRAY,
          description: "4 à 6 lignes simples si type = 'document'.",
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
            },
            required: ["label", "value"],
          },
        },
        documentFooter: {
          type: Type.STRING,
          description: "Courte phrase de rappel si type = 'document'.",
        },
      },
      required: ["type", "title", "contextNote"],
    },
    activities: {
      type: Type.OBJECT,
      properties: {
        matching: {
          type: Type.OBJECT,
          properties: {
            verb: { type: Type.STRING, description: "Reliez" },
            instruction: {
              type: Type.STRING,
              description: "Consigne courte commençant par 'Reliez'.",
            },
            visualCue: {
              type: Type.STRING,
              description: "Ex: '[Icône : flèche entre deux éléments]'",
            },
            pairs: {
              type: Type.ARRAY,
              description: "4 paires simples mot / situation.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  leftText: { type: Type.STRING },
                  rightText: { type: Type.STRING },
                  visualCue: { type: Type.STRING },
                },
                required: ["id", "leftText", "rightText", "visualCue"],
              },
            },
          },
          required: ["verb", "instruction", "visualCue", "pairs"],
        },
        comprehension: {
          type: Type.OBJECT,
          properties: {
            verb: { type: Type.STRING, description: "Cochez" },
            instruction: {
              type: Type.STRING,
              description: "Consigne courte commençant par 'Cochez'.",
            },
            visualCue: {
              type: Type.STRING,
              description: "Ex: '[Icône : case à cocher]'",
            },
            questions: {
              type: Type.ARRAY,
              description: "3 questions courtes de compréhension globale.",
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "3 choix courts.",
                  },
                  correctIndex: { type: Type.INTEGER },
                  feedbackText: {
                    type: Type.STRING,
                    description: "Explication simple et bienveillante (10 mots max).",
                  },
                },
                required: [
                  "id",
                  "question",
                  "options",
                  "correctIndex",
                  "feedbackText",
                ],
              },
            },
          },
          required: ["verb", "instruction", "visualCue", "questions"],
        },
        oralRoleplay: {
          type: Type.OBJECT,
          properties: {
            verb: { type: Type.STRING, description: "Parlez" },
            instruction: {
              type: Type.STRING,
              description: "Consigne courte commençant par 'Parlez'.",
            },
            visualCue: {
              type: Type.STRING,
              description: "Ex: '[Icône : deux personnes qui parlent]'",
            },
            scenario: {
              type: Type.STRING,
              description: "Mise en situation orale simple en 1 phrase.",
            },
            steps: {
              type: Type.ARRAY,
              description: "3 étapes simples d'échange oral guidé.",
              items: {
                type: Type.OBJECT,
                properties: {
                  speaker: { type: Type.STRING },
                  prompt: { type: Type.STRING },
                  starter: { type: Type.STRING },
                },
                required: ["speaker", "prompt", "starter"],
              },
            },
          },
          required: ["verb", "instruction", "visualCue", "scenario", "steps"],
        },
      },
      required: ["matching", "comprehension", "oralRoleplay"],
    },
    multilingualInstructions: {
      type: Type.ARRAY,
      description:
        "Traduction des consignes uniquement dans les langues demandées.",
      items: {
        type: Type.OBJECT,
        properties: {
          languageCode: { type: Type.STRING },
          languageLabel: { type: Type.STRING },
          dir: { type: Type.STRING, description: "'ltr' ou 'rtl'" },
          listen: { type: Type.STRING, description: "Traduction de 'Écoutez'" },
          read: { type: Type.STRING, description: "Traduction de 'Lisez'" },
          match: {
            type: Type.STRING,
            description: "Traduction de 'Reliez les images et les mots'",
          },
          tick: {
            type: Type.STRING,
            description: "Traduction de 'Cochez la bonne réponse'",
          },
          circle: {
            type: Type.STRING,
            description: "Traduction de 'Entourez le bon mot'",
          },
          complete: {
            type: Type.STRING,
            description: "Traduction de 'Complétez la phrase'",
          },
          speak: {
            type: Type.STRING,
            description: "Traduction de 'Parlez avec votre voisin'",
          },
        },
        required: [
          "languageCode",
          "languageLabel",
          "dir",
          "listen",
          "read",
          "match",
          "tick",
          "circle",
          "complete",
          "speak",
        ],
      },
    },
    teacherNotes: {
      type: Type.ARRAY,
      description: "2 à 3 conseils pratiques courts pour le formateur.",
      items: { type: Type.STRING },
    },
  },
  required: [
    "title",
    "theme",
    "durationMinutes",
    "objective",
    "vocabulary",
    "trigger",
    "activities",
    "multilingualInstructions",
    "teacherNotes",
  ],
};

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: "1mb" }));

  app.post("/api/generate-sheet", async (req, res) => {
    try {
      const {
        topic,
        level = "A0",
        region = "Wallonie",
        supportType = "dialogue",
        languages = [],
        customNotes = "",
      } = req.body as {
        topic?: string;
        level?: FleLevel;
        region?: BelgianRegion;
        supportType?: SupportType;
        languages?: InstructionLanguageCode[];
        customNotes?: string;
      };

      if (!topic || typeof topic !== "string" || topic.trim().length < 3) {
        return res.status(400).json({
          error:
            "Veuillez indiquer un thème ou une situation concrète (au moins 3 caractères).",
        });
      }

      const validLanguages = Array.isArray(languages)
        ? languages.filter((code) => code in LANGUAGE_META)
        : [];

      const languagePrompt =
        validLanguages.length > 0
          ? `Traduis uniquement les consignes dans ces langues : ${validLanguages
              .map((code) => `${LANGUAGE_META[code].label} (code: ${code}, dir: ${LANGUAGE_META[code].dir})`)
              .join(", ")}.`
          : "Retourne une liste vide pour multilingualInstructions.";

      const userPrompt = `Crée une fiche pédagogique complète de FLE et citoyenneté en Belgique francophone.
Paramètres demandés :
- Sujet ou situation concrète : ${topic.trim()}
- Niveau du groupe : ${level}
- Ancrage régional : ${region} (${region === "Bruxelles" ? "STIB, Actiris, commune bruxelloise" : "TEC, Forem, maison communale wallonne"})
- Format du support déclencheur : ${supportType === "document" ? "document simplifié (formulaire, convocation, affiche ou carte)" : "dialogue réaliste du quotidien"}
- Consignes multilingues : ${languagePrompt}
${customNotes?.trim() ? `- Précision du formateur : ${customNotes.trim()}` : ""}

Rappel impératif :
- Phrases de 8 à 12 mots maximum.
- Aucun mot tout en majuscules dans les titres ou le texte (casse de phrase stricte).
- 5 à 7 mots de vocabulaire clé avec article et suggestion visuelle entre crochets.`;

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: userPrompt,
        config: {
          systemInstruction: SYSTEM_INSTRUCTION,
          responseMimeType: "application/json",
          responseSchema: sheetResponseSchema,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? "").trim();
      if (!rawText) {
        return res.status(502).json({
          error: "La génération de la fiche est vide. Veuillez réessayer.",
        });
      }

      const parsed = JSON.parse(rawText);

      const sheet: PedagogicalSheet = {
        id: `custom-${Date.now()}`,
        title: parsed.title,
        theme: parsed.theme,
        level,
        region,
        durationMinutes: parsed.durationMinutes || 45,
        objective: parsed.objective,
        vocabulary: parsed.vocabulary || [],
        trigger: {
          ...parsed.trigger,
          type: supportType,
        },
        activities: parsed.activities,
        multilingualInstructions: parsed.multilingualInstructions || [],
        teacherNotes: parsed.teacherNotes || [],
      };

      return res.json({ sheet });
    } catch (error) {
      console.error("Error generating FLE sheet:", error);
      const message =
        error instanceof Error && error.message === "GEMINI_API_KEY_MISSING"
          ? "La clé Gemini API n'est pas configurée dans l'environnement du serveur."
          : "Impossible de créer la fiche pour le moment. Vérifiez votre connexion et réessayez.";
      return res.status(500).json({ error: message });
    }
  });

  app.post("/api/translate-instructions", async (req, res) => {
    try {
      const { languages = [] } = req.body as {
        languages?: InstructionLanguageCode[];
      };

      const validLanguages = Array.isArray(languages)
        ? languages.filter((code) => code in LANGUAGE_META)
        : [];

      if (validLanguages.length === 0) {
        return res.json({ multilingualInstructions: [] });
      }

      const ai = getAiClient();
      const response = await ai.models.generateContent({
        model: "gemini-4-hydrogen",
        contents: `Traduis uniquement ces 7 consignes simples de classe FLE pour adultes débutants dans les langues suivantes : ${validLanguages
          .map((code) => `${LANGUAGE_META[code].label} (code: ${code}, dir: ${LANGUAGE_META[code].dir})`)
          .join(", ")}.

Consignes françaises à traduire avec précision, politesse (vous) et simplicité :
1. listen: "Écoutez"
2. read: "Lisez"
3. match: "Reliez les images et les mots"
4. tick: "Cochez la bonne réponse"
5. circle: "Entourez le bon mot"
6. complete: "Complétez la phrase"
7. speak: "Parlez avec votre voisin"`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                languageCode: { type: Type.STRING },
                languageLabel: { type: Type.STRING },
                dir: { type: Type.STRING },
                listen: { type: Type.STRING },
                read: { type: Type.STRING },
                match: { type: Type.STRING },
                tick: { type: Type.STRING },
                circle: { type: Type.STRING },
                complete: { type: Type.STRING },
                speak: { type: Type.STRING },
              },
              required: [
                "languageCode",
                "languageLabel",
                "dir",
                "listen",
                "read",
                "match",
                "tick",
                "circle",
                "complete",
                "speak",
              ],
            },
          },
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });

      const rawText = (response.text ?? "[]").trim();
      const multilingualInstructions = JSON.parse(rawText);
      return res.json({ multilingualInstructions });
    } catch (error) {
      console.error("Error translating instructions:", error);
      return res.status(500).json({
        error: "Impossible de traduire les consignes pour le moment.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Atelier FLE Belgique server listening on port ${PORT}`);
  });
}

startServer();
