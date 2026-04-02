import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { db } from "@/lib/db";

import { logger } from '@/lib/logger';
// GET - Récupérer un template spécifique
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { id } = await params;

    const template = await db.template.findFirst({
      where: {
        id,
        profileId: session.user.id,
      },
    });

    if (!template) {
      return NextResponse.json({ error: "Template non trouvé" }, { status: 404 });
    }

    return NextResponse.json(template);
  } catch (error) {
    logger.error("templates-id", "Error fetching template:", error);
    return NextResponse.json(
      { error: "Erreur lors de la récupération du template" },
      { status: 500 }
    );
  }
}

// PUT - Mettre à jour un template
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { 
      name, 
      type, 
      category, 
      subject, 
      body: templateBody, 
      tone,
      language,
      isDefault, 
      isActive 
    } = body;

    // Vérifier que le template appartient à l'utilisateur
    const existing = await db.template.findFirst({
      where: { id, profileId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Template non trouvé" }, { status: 404 });
    }

    // Si c'est un template par défaut, retirer le flag des autres
    if (isDefault && !existing.isDefault) {
      await db.template.updateMany({
        where: {
          profileId: session.user.id,
          type: type || existing.type,
          category: category || existing.category,
          id: { not: id },
        },
        data: { isDefault: false },
      });
    }

    const template = await db.template.update({
      where: { id },
      data: {
        name: name || existing.name,
        type: type || existing.type,
        category: category || existing.category,
        subject: subject !== undefined ? subject : existing.subject,
        body: templateBody || existing.body,
        tone: tone || existing.tone,
        language: language || existing.language,
        isDefault: isDefault !== undefined ? isDefault : existing.isDefault,
        isActive: isActive !== undefined ? isActive : existing.isActive,
      },
    });

    return NextResponse.json(template);
  } catch (error) {
    logger.error("templates-id", "Error updating template:", error);
    return NextResponse.json(
      { error: "Erreur lors de la mise à jour du template" },
      { status: 500 }
    );
  }
}

// DELETE - Supprimer un template
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Non autorisé" }, { status: 401 });
    }

    const { id } = await params;

    // Vérifier que le template appartient à l'utilisateur
    const existing = await db.template.findFirst({
      where: { id, profileId: session.user.id },
    });

    if (!existing) {
      return NextResponse.json({ error: "Template non trouvé" }, { status: 404 });
    }

    // Empêcher la suppression des templates par défaut
    if (existing.isDefault) {
      return NextResponse.json({ 
        error: "Les templates par défaut ne peuvent pas être supprimés. Dupliquez-les pour créer une copie modifiable." 
      }, { status: 400 });
    }

    await db.template.delete({
      where: { id },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    logger.error("templates-id", "Error deleting template:", error);
    return NextResponse.json(
      { error: "Erreur lors de la suppression du template" },
      { status: 500 }
    );
  }
}
