import { PrismaClient, Role, QuestionType, ModuleStatus } from '@prisma/client'
import bcrypt from 'bcryptjs'
import { putObject, getStorageDriver } from '../src/lib/storage.js'

const prisma = new PrismaClient()

const samplePdf = `%PDF-1.4
1 0 obj<< /Type /Catalog /Pages 2 0 R >>endobj
2 0 obj<< /Type /Pages /Kids [3 0 R] /Count 1 >>endobj
3 0 obj<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources<< /Font<< /F1 5 0 R >> >>endobj
4 0 obj<< /Length 120 >>stream
BT /F1 18 Tf 72 720 Td (Workplace Safety Essentials) Tj 0 -28 Td /F1 12 Tf (Read this material, then mark complete and take the quiz.) Tj ET
endstream endobj
5 0 obj<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>endobj
xref
0 6
0000000000 65535 f 
0000000009 00000 n 
0000000058 00000 n 
0000000115 00000 n 
0000000266 00000 n 
0000000438 00000 n 
trailer<< /Size 6 /Root 1 0 R >>
startxref
511
%%EOF
`

async function main() {
  const passwordHash = await bcrypt.hash('Password123!', 10)

  await prisma.user.upsert({
    where: { workId: 'ADMIN001' },
    update: {},
    create: {
      name: 'System Admin',
      workId: 'ADMIN001',
      ic: '900101015555',
      department: 'IT',
      passwordHash,
      role: Role.ADMIN,
    },
  })

  const trainer = await prisma.user.upsert({
    where: { workId: 'TRN001' },
    update: {},
    create: {
      name: 'Aisha Trainer',
      workId: 'TRN001',
      ic: '880202025555',
      department: 'Learning & Development',
      passwordHash,
      role: Role.TRAINER,
    },
  })

  await prisma.user.upsert({
    where: { workId: 'EMP001' },
    update: {},
    create: {
      name: 'Ali Employee',
      workId: 'EMP001',
      ic: '950303035555',
      department: 'Operations',
      passwordHash,
      role: Role.EMPLOYEE,
    },
  })

  const existing = await prisma.trainingModule.findFirst({
    where: { title: 'Workplace Safety Essentials' },
    include: { materials: true, questions: true },
  })

  if (!existing) {
    const filename = `seed-safety-${Date.now()}.pdf`
    const body = Buffer.from(samplePdf)
    await putObject(filename, body, 'application/pdf')

    await prisma.trainingModule.create({
      data: {
        title: 'Workplace Safety Essentials',
        description:
          'Core safety rules for all staff. Read the material, then pass the quiz at 80%.',
        status: ModuleStatus.PUBLISHED,
        passMark: 80,
        maxAttempts: 3,
        creatorId: trainer.id,
        materials: {
          create: {
            fileName: 'workplace-safety.pdf',
            mimeType: 'application/pdf',
            filePath: filename,
            fileSize: body.length,
          },
        },
        questions: {
          create: [
            {
              type: QuestionType.SINGLE_CHOICE,
              prompt: 'What should you do first when you discover a fire?',
              optionsJson: JSON.stringify([
                'Raise the alarm',
                'Hide under a desk',
                'Finish your work',
                'Open all windows',
              ]),
              answerJson: JSON.stringify('Raise the alarm'),
              points: 1,
              explanation: 'Alert others immediately so evacuation can begin.',
              sortOrder: 0,
            },
            {
              type: QuestionType.TRUE_FALSE,
              prompt: 'Blocking emergency exits is allowed during busy hours.',
              optionsJson: JSON.stringify([true, false]),
              answerJson: JSON.stringify(false),
              points: 1,
              explanation: 'Exits must stay clear at all times.',
              sortOrder: 1,
            },
            {
              type: QuestionType.MULTI_CHOICE,
              prompt: 'Which items belong in a basic first-aid kit? (select all)',
              optionsJson: JSON.stringify([
                'Bandages',
                'Antiseptic wipes',
                'Flammable solvent',
                'Sterile gloves',
              ]),
              answerJson: JSON.stringify(['Bandages', 'Antiseptic wipes', 'Sterile gloves']),
              points: 2,
              explanation: 'Flammable solvent is not a first-aid supply.',
              sortOrder: 2,
            },
            {
              type: QuestionType.ORDERING,
              prompt: 'Order the emergency response steps.',
              optionsJson: JSON.stringify([
                'Evacuate',
                'Assess danger',
                'Call emergency services',
                'Account for colleagues',
              ]),
              answerJson: JSON.stringify([
                'Assess danger',
                'Call emergency services',
                'Evacuate',
                'Account for colleagues',
              ]),
              points: 2,
              explanation: 'Assess, call, evacuate, then account.',
              sortOrder: 3,
            },
            {
              type: QuestionType.MATCHING,
              prompt: 'Match hazard to correct control.',
              optionsJson: JSON.stringify([
                { left: 'Wet floor', rights: ['Wet floor sign', 'Ear plugs', 'Fire blanket'] },
                { left: 'Loud machinery', rights: ['Wet floor sign', 'Ear plugs', 'Fire blanket'] },
                { left: 'Small fire', rights: ['Wet floor sign', 'Ear plugs', 'Fire blanket'] },
              ]),
              answerJson: JSON.stringify({
                'Wet floor': 'Wet floor sign',
                'Loud machinery': 'Ear plugs',
                'Small fire': 'Fire blanket',
              }),
              points: 2,
              explanation: 'Each hazard has a matching control measure.',
              sortOrder: 4,
            },
            {
              type: QuestionType.SHORT_ANSWER,
              prompt: 'What does PPE stand for?',
              optionsJson: JSON.stringify([]),
              answerJson: JSON.stringify('personal protective equipment'),
              points: 1,
              explanation: 'Personal Protective Equipment.',
              sortOrder: 5,
            },
            {
              type: QuestionType.SCENARIO,
              prompt: 'A colleague collapses and is unresponsive. What is the best immediate action?',
              optionsJson: JSON.stringify([
                'Call emergency services and start first aid if trained',
                'Wait 10 minutes to see if they wake up',
                'Move them to another floor alone',
                'Post about it on the team chat only',
              ]),
              answerJson: JSON.stringify(
                'Call emergency services and start first aid if trained',
              ),
              points: 2,
              explanation: 'Get professional help fast and assist within your training.',
              sortOrder: 6,
            },
          ],
        },
      },
    })
  }

  console.log('Seed ready:')
  console.log(`  storage=${getStorageDriver()}`)
  console.log('  ADMIN    workId=ADMIN001  password=Password123!')
  console.log('  TRAINER  workId=TRN001    password=Password123!')
  console.log('  EMPLOYEE workId=EMP001    password=Password123!')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
