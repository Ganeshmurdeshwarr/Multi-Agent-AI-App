import express from "express"
import { agent } from "../controllers/agent.controller.js"
import {
  deletePdfDocument,
  listPdfDocuments,
} from "../controllers/pdfDocument.controller.js"
import multer from "../config/multer.js"


const router = express.Router()

router.post("/chat" ,multer.single("file"), agent)
router.get("/documents", listPdfDocuments)
router.delete("/documents/:documentId", deletePdfDocument)

export default router