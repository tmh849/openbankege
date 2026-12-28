-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "public"."UserRole" AS ENUM ('STUDENT', 'ADMIN', 'EDITOR');

-- CreateEnum
CREATE TYPE "public"."AnswerType" AS ENUM ('INTEGER', 'DECIMAL', 'STRING', 'DIGIT_SEQUENCE', 'NUMBER_SET', 'MULTIPLE_CHOICE', 'LONG_TEXT');

-- CreateEnum
CREATE TYPE "public"."TaskStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'FLAGGED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "public"."SessionMode" AS ENUM ('STOPWATCH', 'LIMIT', 'NONE');

-- CreateEnum
CREATE TYPE "public"."SessionStatus" AS ENUM ('ACTIVE', 'FINISHED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "public"."SessionTaskState" AS ENUM ('NOT_OPENED', 'OPENED', 'ANSWERED');

-- CreateEnum
CREATE TYPE "public"."ReportStatus" AS ENUM ('OPEN', 'REVIEWING', 'RESOLVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "public"."AttemptStatus" AS ENUM ('CORRECT', 'INCORRECT', 'UNANSWERED', 'SELF_ASSESSED');

-- CreateTable
CREATE TABLE "public"."User" (
    "id" UUID NOT NULL,
    "email" TEXT,
    "passwordHash" TEXT,
    "role" "public"."UserRole" NOT NULL DEFAULT 'STUDENT',
    "isGuest" BOOLEAN NOT NULL DEFAULT true,
    "emailVerified" TIMESTAMP(3),
    "convertedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Subject" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Subject_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TaskNumber" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "topic" TEXT,
    "maxScore" INTEGER NOT NULL DEFAULT 1,
    "answerType" "public"."AnswerType" NOT NULL,
    "isPartTwo" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "TaskNumber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Source" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "url" TEXT,
    "license" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Task" (
    "id" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "taskNumberId" UUID NOT NULL,
    "sourceId" UUID NOT NULL,
    "externalId" TEXT,
    "year" INTEGER,
    "variantInfo" TEXT,
    "statementMarkdown" TEXT NOT NULL,
    "statementImages" JSONB NOT NULL DEFAULT '[]',
    "attachments" JSONB NOT NULL DEFAULT '[]',
    "answerType" "public"."AnswerType" NOT NULL,
    "difficulty" INTEGER NOT NULL DEFAULT 2,
    "topics" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "contentHash" TEXT NOT NULL,
    "status" "public"."TaskStatus" NOT NULL DEFAULT 'DRAFT',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Task_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TaskAnswerKey" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "correctAnswer" JSONB NOT NULL,
    "acceptedAnswers" JSONB NOT NULL DEFAULT '[]',
    "solutionMarkdown" TEXT NOT NULL,
    "solutionImages" JSONB NOT NULL DEFAULT '[]',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "TaskAnswerKey_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PracticeSession" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "subjectId" UUID NOT NULL,
    "config" JSONB NOT NULL,
    "mode" "public"."SessionMode" NOT NULL,
    "timeLimitSeconds" INTEGER,
    "startedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "endedAt" TIMESTAMP(3),
    "status" "public"."SessionStatus" NOT NULL DEFAULT 'ACTIVE',
    "totalScore" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PracticeSession_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SessionTask" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "position" INTEGER NOT NULL,
    "state" "public"."SessionTaskState" NOT NULL DEFAULT 'NOT_OPENED',
    "openedAt" TIMESTAMP(3),
    "timeSpentSeconds" INTEGER NOT NULL DEFAULT 0,
    "markedForReview" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "SessionTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Attempt" (
    "id" UUID NOT NULL,
    "sessionTaskId" UUID NOT NULL,
    "userAnswer" JSONB,
    "status" "public"."AttemptStatus" NOT NULL DEFAULT 'UNANSWERED',
    "isCorrect" BOOLEAN,
    "score" INTEGER,
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Attempt_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."TaskReport" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "comment" TEXT,
    "status" "public"."ReportStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TaskReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Favorite" (
    "id" UUID NOT NULL,
    "taskId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Favorite_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."AuditLog" (
    "id" UUID NOT NULL,
    "actorId" UUID,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT,
    "metadata" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."SessionPause" (
    "id" UUID NOT NULL,
    "sessionId" UUID NOT NULL,
    "pausedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resumedAt" TIMESTAMP(3),

    CONSTRAINT "SessionPause_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE INDEX "User_isGuest_createdAt_idx" ON "public"."User"("isGuest", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Subject_slug_key" ON "public"."Subject"("slug");

-- CreateIndex
CREATE INDEX "TaskNumber_subjectId_idx" ON "public"."TaskNumber"("subjectId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskNumber_subjectId_number_key" ON "public"."TaskNumber"("subjectId", "number");

-- CreateIndex
CREATE UNIQUE INDEX "Source_slug_key" ON "public"."Source"("slug");

-- CreateIndex
CREATE INDEX "Task_subjectId_status_taskNumberId_idx" ON "public"."Task"("subjectId", "status", "taskNumberId");

-- CreateIndex
CREATE INDEX "Task_sourceId_status_idx" ON "public"."Task"("sourceId", "status");

-- CreateIndex
CREATE INDEX "Task_contentHash_idx" ON "public"."Task"("contentHash");

-- CreateIndex
CREATE UNIQUE INDEX "Task_sourceId_externalId_key" ON "public"."Task"("sourceId", "externalId");

-- CreateIndex
CREATE UNIQUE INDEX "TaskAnswerKey_taskId_key" ON "public"."TaskAnswerKey"("taskId");

-- CreateIndex
CREATE INDEX "PracticeSession_userId_createdAt_idx" ON "public"."PracticeSession"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "PracticeSession_status_startedAt_idx" ON "public"."PracticeSession"("status", "startedAt");

-- CreateIndex
CREATE INDEX "SessionTask_sessionId_state_idx" ON "public"."SessionTask"("sessionId", "state");

-- CreateIndex
CREATE UNIQUE INDEX "SessionTask_sessionId_position_key" ON "public"."SessionTask"("sessionId", "position");

-- CreateIndex
CREATE UNIQUE INDEX "SessionTask_sessionId_taskId_key" ON "public"."SessionTask"("sessionId", "taskId");

-- CreateIndex
CREATE INDEX "Attempt_sessionTaskId_createdAt_idx" ON "public"."Attempt"("sessionTaskId", "createdAt");

-- CreateIndex
CREATE INDEX "TaskReport_taskId_status_idx" ON "public"."TaskReport"("taskId", "status");

-- CreateIndex
CREATE INDEX "TaskReport_userId_createdAt_idx" ON "public"."TaskReport"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "Favorite_userId_createdAt_idx" ON "public"."Favorite"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Favorite_userId_taskId_key" ON "public"."Favorite"("userId", "taskId");

-- CreateIndex
CREATE INDEX "AuditLog_actorId_createdAt_idx" ON "public"."AuditLog"("actorId", "createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "public"."AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "SessionPause_sessionId_pausedAt_idx" ON "public"."SessionPause"("sessionId", "pausedAt");

-- AddForeignKey
ALTER TABLE "public"."TaskNumber" ADD CONSTRAINT "TaskNumber_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "public"."Subject"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Task" ADD CONSTRAINT "Task_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "public"."Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Task" ADD CONSTRAINT "Task_taskNumberId_fkey" FOREIGN KEY ("taskNumberId") REFERENCES "public"."TaskNumber"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Task" ADD CONSTRAINT "Task_sourceId_fkey" FOREIGN KEY ("sourceId") REFERENCES "public"."Source"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TaskAnswerKey" ADD CONSTRAINT "TaskAnswerKey_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "public"."Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PracticeSession" ADD CONSTRAINT "PracticeSession_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."PracticeSession" ADD CONSTRAINT "PracticeSession_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "public"."Subject"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SessionTask" ADD CONSTRAINT "SessionTask_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SessionTask" ADD CONSTRAINT "SessionTask_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "public"."Task"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Attempt" ADD CONSTRAINT "Attempt_sessionTaskId_fkey" FOREIGN KEY ("sessionTaskId") REFERENCES "public"."SessionTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TaskReport" ADD CONSTRAINT "TaskReport_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "public"."Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."TaskReport" ADD CONSTRAINT "TaskReport_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Favorite" ADD CONSTRAINT "Favorite_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "public"."Task"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Favorite" ADD CONSTRAINT "Favorite_userId_fkey" FOREIGN KEY ("userId") REFERENCES "public"."User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "public"."User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."SessionPause" ADD CONSTRAINT "SessionPause_sessionId_fkey" FOREIGN KEY ("sessionId") REFERENCES "public"."PracticeSession"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "PracticeSession"
  ADD CHECK (("mode" = 'LIMIT' AND "timeLimitSeconds" IS NOT NULL AND "timeLimitSeconds" > 0)
          OR ("mode" <> 'LIMIT' AND "timeLimitSeconds" IS NULL)),
  ADD CHECK (("status" = 'ACTIVE') = ("endedAt" IS NULL)),
  ADD CHECK ("endedAt" >= "startedAt");
ALTER TABLE "SessionPause" ADD CHECK ("resumedAt" >= "pausedAt");
CREATE UNIQUE INDEX one_open_pause ON "SessionPause" ("sessionId") WHERE "resumedAt" IS NULL;
ALTER TABLE "SessionTask" ADD CHECK ("position" > 0 AND "timeSpentSeconds" >= 0);
ALTER TABLE "TaskNumber" ADD CHECK ("number" > 0 AND "maxScore" > 0);
