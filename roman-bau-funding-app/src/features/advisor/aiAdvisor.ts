import type {
  CashFlowInputs,
  CompanyProfile,
  FundingOpportunity,
  Investment,
} from '../../data/types'
import { compareFinancing, DEFAULT_CONTEXT, type OptimizerContext } from '../investment/investmentOptimizer'
import { monthlyDebtService, monthlyOperatingCosts, getScenario, simulateCashFlow } from '../cashflow/cashFlowEngine'
import { amortize } from '../loan/loanCalculator'
import { daysUntilDeadline } from '../funding/fundingEngine'

export interface AdvisorContext {
  company: CompanyProfile | undefined
  funding: FundingOpportunity[]
  investments: Investment[]
  cashflow: CashFlowInputs | undefined
}

export interface AdvisorAnswer {
  title: string
  /** Paragraphs of the answer body. */
  body: string[]
  /** Which local records the answer was derived from. */
  sources: string[]
  /** True when the answer leans on DEMO/unverified funding records. */
  usesUnverifiedData: boolean
  /** Set when the advisor cannot answer from local data. */
  unanswered?: string
}

const fmt = (n: number): string =>
  new Intl.NumberFormat('de-AT', { maximumFractionDigits: 0 }).format(Math.round(n))

const NEVERIFICAT_NOTE =
  'NEVERIFICAT: raspunsul foloseste inregistrari marcate DEMO din baza de finantari. Sumele si conditiile nu sunt confirmate de o sursa oficiala — verifica pe site-ul institutiei inainte de orice decizie.'

interface Rule {
  id: string
  /**
   * Lower number = more specific, evaluated first. Ordering matters because
   * broad rules (e.g. "how do I finance equipment") would otherwise swallow
   * narrow ones that share vocabulary ("can I buy now without losing funding").
   */
  specificity: number
  /** Keywords; the rule fires when enough of them appear in the question. */
  match: (q: string) => boolean
  run: (ctx: AdvisorContext) => AdvisorAnswer
}

const has = (q: string, ...words: string[]): boolean => words.some((w) => q.includes(w))

function optimizerContextFrom(ctx: AdvisorContext): OptimizerContext {
  const cf = ctx.cashflow
  if (!cf) return DEFAULT_CONTEXT
  return {
    ...DEFAULT_CONTEXT,
    availableCashEur: cf.initialCashEur + cf.privateLoanEur + cf.creditsEur,
    privateLoanAvailableEur: cf.privateLoanEur,
  }
}

const RULES: Rule[] = [
  // ---- 1. How should I finance a piece of equipment? ----------------------
  {
    id: 'equipment-financing',
    specificity: 50,
    match: (q) =>
      has(q, 'minibagger', 'excavator', 'utilaj', 'dumper', 'duba', 'scule', 'echipament', 'cumpar', 'achizit') &&
      has(q, 'finant', 'cum', 'platesc', 'cumpar', 'leasing', 'credit', 'recomand'),
    run: (ctx) => {
      if (ctx.investments.length === 0) {
        return {
          title: 'Finantarea unui utilaj',
          body: [],
          sources: [],
          usesUnverifiedData: false,
          unanswered:
            'NEVERIFICAT: nu am nicio investitie inregistrata. Adauga utilajul in pagina "Planificator investitii" (nume + suma) si repet analiza cu cifre reale.',
        }
      }
      const oc = optimizerContextFrom(ctx)
      const target =
        ctx.investments.find((i) => i.priority === 'critic' && i.amountEur >= 5000) ??
        [...ctx.investments].sort((a, b) => b.amountEur - a.amountEur)[0]
      const cmp = compareFinancing(target, oc)
      const top3 = cmp.options.slice(0, 3)

      const body = [
        `Pentru ${target.name} (${fmt(target.amountEur)} EUR) am comparat ${cmp.options.length} variante de finantare cu amortizare reala.`,
        `RECOMANDARE: ${cmp.recommended.label} — scor ${cmp.recommended.score}/100. Avans ${fmt(cmp.recommended.upfrontCashEur)} EUR, rata lunara ${fmt(cmp.recommended.monthlyPaymentEur)} EUR pe ${cmp.recommended.termMonths} luni, cost total ${fmt(cmp.recommended.totalCostEur)} EUR (din care dobanda ${fmt(cmp.recommended.totalInterestEur)} EUR).`,
        `Clasament: ${top3.map((o, idx) => `${idx + 1}. ${o.label} (${o.score}/100, total ${fmt(o.totalCostEur)} EUR)`).join(' | ')}`,
        `Argumente pro: ${cmp.recommended.pros.join('; ')}.`,
        `Riscuri: ${cmp.recommended.cons.join('; ')}.`,
        ...cmp.reasoning.slice(2),
      ]
      return {
        title: `Cum finantez: ${target.name}`,
        body,
        sources: ['Planificator investitii', 'Motor de optimizare a finantarii', 'Simulator cash flow'],
        usesUnverifiedData: true,
      }
    },
  },

  // ---- 2. aws erp-Kredit combinations -------------------------------------
  {
    id: 'aws-combinations',
    specificity: 20,
    match: (q) => has(q, 'aws', 'erp', 'garantie', 'combin', 'cumul', 'de-minimis', 'deminimis'),
    run: (ctx) => {
      const aws = ctx.funding.filter(
        (f) => f.institution.toLowerCase().includes('aws') || f.id.startsWith('aws-'),
      )
      if (aws.length === 0) {
        return {
          title: 'Combinatii aws',
          body: [],
          sources: [],
          usesUnverifiedData: false,
          unanswered: 'NEVERIFICAT: nu am nicio inregistrare aws in baza locala de finantari.',
        }
      }
      const deMinimis = ctx.funding.filter((f) => f.deMinimis)
      const body = [
        `Am gasit ${aws.length} programe aws in baza locala: ${aws.map((f) => f.name).join(', ')}.`,
        ...aws.map((f) => `${f.name} — combinabilitate: ${f.combinable}`),
        `Regula practica din datele locale: erp-Kredit (credit) si aws Garantie (garantie) se adreseaza unor lucruri diferite — creditul iti da banii, garantia face creditul posibil cand nu ai colateral. De aceea se folosesc de obicei IMPREUNA pe acelasi proiect.`,
        `Un grant nerambursabil (ex. Land OO) pe acelasi obiect se poate cumula doar in limita intensitatii maxime a ajutorului. ${deMinimis.length} din programele inregistrate sunt de-minimis, deci intra intr-un plafon comun pe firma pe o perioada de referinta — daca le folosesti pe toate, plafonul se poate epuiza.`,
        `ATENTIE: ${aws.filter((f) => f.mustApplyBeforeStart).length} dintre programele aws din lista cer depunerea INAINTE de Projektstart.`,
      ]
      return {
        title: 'Combinatii aws erp-Kredit / Garantie / granturi',
        body,
        sources: aws.map((f) => `Baza de finantari: ${f.name} (DEMO)`),
        usesUnverifiedData: true,
      }
    },
  },

  // ---- 3. Projektstart / deadline check -----------------------------------
  {
    id: 'projektstart',
    specificity: 30,
    match: (q) =>
      has(q, 'projektstart', 'inainte', 'stop', 'cumpar acum', 'pot cumpara', 'deadline', 'termen', 'expira', 'pierd'),
    run: (ctx) => {
      const blocking = ctx.funding.filter((f) => f.mustApplyBeforeStart && f.status !== 'inchis')
      const expiring = ctx.funding
        .map((f) => ({ f, days: daysUntilDeadline(f) }))
        .filter((x) => x.days !== null && x.days >= 0 && x.days <= 120)
        .sort((a, b) => (a.days ?? 0) - (b.days ?? 0))

      const body = [
        blocking.length > 0
          ? `STOP — NU CUMPARA INCA. ${blocking.length} programe din baza locala cer depunerea cererii INAINTE de inceperea proiectului: ${blocking.map((f) => f.name).join(', ')}.`
          : 'Nu am gasit programe care sa impuna depunerea inainte de Projektstart.',
        'Ce inseamna "Projektstart" in practica: prima obligatie ferma. O comanda semnata, un avans platit, un contract de leasing semnat sau chiar o factura emisa pot conta ca inceput de proiect. O simpla oferta (Angebot) NU declanseaza Projektstart — deci poti cere oferte linistit.',
        expiring.length > 0
          ? `Termene apropiate (sub 120 de zile): ${expiring.map((x) => `${x.f.name} — ${x.days} zile (${x.f.deadline})`).join(' | ')}.`
          : 'Nicio inregistrare cu termen sub 120 de zile.',
        'Ordinea corecta: (1) cere oferte, (2) depune cererea, (3) asteapta aprobarea scrisa, (4) abia apoi comanzi.',
      ]
      return {
        title: 'Verificare Projektstart si termene',
        body,
        sources: ['Baza de finantari (DEMO)'],
        usesUnverifiedData: true,
      }
    },
  },

  // ---- 4. Can I afford the private loan given my cash flow? ---------------
  {
    id: 'private-loan-feasibility',
    specificity: 25,
    match: (q) =>
      has(q, 'imprumut', 'privat', 'familie', 'darlehen', 'gesellschafter', 'rata') &&
      has(q, 'pot', 'permit', 'sustin', 'duc', 'fezabil', 'rambursez', 'rata', 'imi'),
    run: (ctx) => {
      const cf = ctx.cashflow
      if (!cf) {
        return {
          title: 'Fezabilitatea imprumutului privat',
          body: [],
          sources: [],
          usesUnverifiedData: false,
          unanswered:
            'NEVERIFICAT: nu am date de cash flow salvate. Completeaza pagina "Simulator Cash Flow" (venit lunar, costuri, termen de plata) si reia intrebarea.',
        }
      }
      const principal = cf.privateLoanEur > 0 ? cf.privateLoanEur : 30000
      const loan = amortize(principal, 5, 5)
      const scenario = getScenario('realist')
      const costs = monthlyOperatingCosts(cf, scenario)
      const currentDebt = monthlyDebtService(cf)
      const withLoan: CashFlowInputs = { ...cf, loanRatesEur: currentDebt + loan.monthlyPayment, privateLoanEur: principal }
      const sim = simulateCashFlow(withLoan, 'realist', 24)
      const stress = simulateCashFlow(withLoan, 'stress', 24)

      const monthlySurplus = cf.monthlyRevenueEur - costs - currentDebt
      const coverage = loan.monthlyPayment > 0 ? monthlySurplus / loan.monthlyPayment : Infinity

      const verdict =
        sim.minBalanceEur < 0
          ? 'NU — in scenariul realist soldul devine negativ chiar si cu imprumutul inclus.'
          : coverage >= 2
            ? 'DA — surplusul lunar acopera rata de peste 2 ori, marja este confortabila.'
            : coverage >= 1.2
              ? 'DA, dar cu marja subtire — surplusul acopera rata, insa o luna slaba te pune in dificultate.'
              : 'RISCANT — surplusul lunar abia acopera rata.'

      const body = [
        `Imprumut analizat: ${fmt(principal)} EUR la 5% pe 5 ani → rata ${fmt(loan.monthlyPayment)} EUR/luna, dobanda totala ${fmt(loan.totalInterest)} EUR, total rambursat ${fmt(loan.totalPaid)} EUR.`,
        `Surplus lunar actual (venit ${fmt(cf.monthlyRevenueEur)} - costuri ${fmt(costs)} - rate existente ${fmt(currentDebt)}) = ${fmt(monthlySurplus)} EUR. Acoperirea ratei: ${coverage === Infinity ? 'n/a' : `${coverage.toFixed(1)}x`}.`,
        `VERDICT: ${verdict}`,
        `Scenariul realist pe 24 de luni: sold minim ${fmt(sim.minBalanceEur)} EUR, sold final ${fmt(sim.endBalanceEur)} EUR.`,
        `Stress-test (venit -30%, plati intarziate cu 60 de zile, defectiune de 5.000 EUR): sold minim ${fmt(stress.minBalanceEur)} EUR. ${stress.minBalanceEur < 0 ? 'In criza NU rezisti fara capital suplimentar sau fara amanarea ratelor — negociaza din start o perioada de gratie (tilgungsfrei) in contractul cu familia.' : 'Rezisti si in scenariul de criza.'}`,
        'Conditie formala: contractul de imprumut trebuie sa fie scris, cu dobanda de piata (fremdublich), scadentar si transfer bancar — altfel fiscul il poate recalifica.',
      ]
      return {
        title: 'Imi permit imprumutul privat?',
        body,
        sources: ['Simulator Cash Flow (date locale)', 'Calculator imprumut privat'],
        usesUnverifiedData: false,
      }
    },
  },

  // ---- 5. Working capital need for a payment term -------------------------
  {
    id: 'working-capital',
    specificity: 10,
    match: (q) =>
      has(q, 'capital de lucru', 'working capital', 'lichidit', 'zile', 'plata', 'incasez', 'factoring', 'termen de plata'),
    run: (ctx) => {
      const cf = ctx.cashflow
      if (!cf) {
        return {
          title: 'Necesarul de capital de lucru',
          body: [],
          sources: [],
          usesUnverifiedData: false,
          unanswered:
            'NEVERIFICAT: nu am date de cash flow salvate. Completeaza "Simulator Cash Flow" pentru a calcula necesarul de capital de lucru.',
        }
      }
      const scenario = getScenario('realist')
      const costs = monthlyOperatingCosts(cf, scenario)
      const debt = monthlyDebtService(cf)
      const sim = simulateCashFlow(cf, 'realist', 12)
      const term = cf.clientPaymentTermDays
      const need = sim.workingCapitalNeedEur
      const available = cf.initialCashEur + cf.privateLoanEur + cf.creditsEur
      const gap = need - available

      const body = [
        `La un termen de incasare de ${term} zile, banii pentru o lucrare facuta in luna 1 intra abia in luna ${Math.ceil(term / 30) + 1}. Intre timp platesti combustibil, salarii, SVS si materiale din buzunar.`,
        `Costuri lunare de acoperit: ${fmt(costs)} EUR operationale + ${fmt(debt)} EUR serviciul datoriei = ${fmt(costs + debt)} EUR/luna.`,
        `NECESAR DE CAPITAL DE LUCRU: ~${fmt(need)} EUR (${(term / 30).toFixed(1)} luni de costuri acoperite in avans).`,
        `Capital disponibil in prezent: ${fmt(available)} EUR. ${gap > 0 ? `DEFICIT de ${fmt(gap)} EUR — trebuie acoperit inainte de a lua lucrari mari.` : `Acoperire suficienta, cu o marja de ${fmt(-gap)} EUR.`}`,
        `Sold minim proiectat pe 12 luni (scenariu realist): ${fmt(sim.minBalanceEur)} EUR.`,
        term >= 45
          ? 'Optiuni de reducere a golului: (1) factoring — incasezi ~90% din factura imediat, cost tipic 1-3%; (2) facturare partiala pe stadii de lucrare (Teilrechnungen) in loc de o factura la final; (3) negocierea unui avans (Anzahlung) la semnarea comenzii; (4) termen de plata mai lung la furnizorii tai, ca sa sincronizezi iesirile cu intrarile.'
          : 'Termenul de plata este rezonabil — riscul principal ramane concentrarea pe un singur client.',
        ...sim.warnings,
      ]
      return {
        title: `Necesar de capital de lucru la ${term} zile termen de plata`,
        body,
        sources: ['Simulator Cash Flow (date locale)'],
        usesUnverifiedData: false,
      }
    },
  },

  // ---- 6. Which programmes am I eligible for? -----------------------------
  {
    id: 'eligibility-overview',
    specificity: 60,
    match: (q) => has(q, 'eligibil', 'ce pot', 'la ce', 'ce finant', 'ce programe', 'lista', 'prioritate', 'incep'),
    run: (ctx) => {
      const top = ctx.funding
        .filter((f) => f.relevanceScore === 'A' || f.relevanceScore === 'B')
        .sort((a, b) => a.relevanceScore.localeCompare(b.relevanceScore))
      if (top.length === 0) {
        return {
          title: 'Programe relevante',
          body: [],
          sources: [],
          usesUnverifiedData: false,
          unanswered: 'NEVERIFICAT: nu exista programe cu scor A sau B in baza locala.',
        }
      }
      const zuschuss = top.filter((f) => f.zuschuss)
      const body = [
        `${top.length} programe cu relevanta A/B pentru profilul firmei (${ctx.company?.gewerbe ?? 'profil incomplet'}, ${ctx.company?.bundesland ?? 'regiune nespecificata'}).`,
        `Incepe cu banii care NU se ramburseaza — ${zuschuss.length} granturi: ${zuschuss.map((f) => `${f.name} (pana la ${fmt(f.amountMax)} EUR, ${f.fundedPercent}%)`).join('; ')}.`,
        `Apoi credite si garantii: ${top.filter((f) => f.kredit || f.garantie).map((f) => f.name).join('; ')}.`,
        `Ordinea recomandata: (1) NeuFoG inainte de infiintare, (2) grant regional Land OO, (3) aws erp-Kredit prin banca + aws Garantie daca banca cere colateral, (4) imprumut privat pentru capitalul de lucru.`,
      ]
      return {
        title: 'La ce programe sunt relevant?',
        body,
        sources: top.map((f) => `Baza de finantari: ${f.name} (DEMO)`),
        usesUnverifiedData: true,
      }
    },
  },
]

export const EXAMPLE_QUESTIONS: string[] = [
  'Cum finantez cel mai bine Minibagger-ul de 25.000 EUR?',
  'Pot combina aws erp-Kredit cu aws Garantie si cu grantul regional?',
  'Pot sa cumpar utilajul acum sau pierd finantarea (Projektstart)?',
  'Imi permit un imprumut privat de 30.000 EUR cu cash flow-ul actual?',
  'De cat capital de lucru am nevoie la un termen de plata de 60 de zile?',
  'La ce programe de finantare sunt eligibil?',
]

export function ask(question: string, ctx: AdvisorContext): AdvisorAnswer {
  const q = question.toLowerCase().trim()
  if (!q) {
    return {
      title: 'Intrebare goala',
      body: [],
      sources: [],
      usesUnverifiedData: false,
      unanswered: 'Scrie o intrebare. Vezi exemplele de mai jos.',
    }
  }

  const rule = [...RULES].sort((a, b) => a.specificity - b.specificity).find((r) => r.match(q))
  if (!rule) {
    return {
      title: 'Nu pot raspunde din datele locale',
      body: [],
      sources: [],
      usesUnverifiedData: false,
      unanswered:
        'NEVERIFICAT: nu pot raspunde la aceasta intrebare din datele locale. Acest consilier este determinist si foloseste EXCLUSIV profilul firmei, baza de finantari si calculatoarele din aplicatie — nu are acces la internet si nu ghiceste. ' +
        'Reformuleaza folosind unul dintre subiectele acoperite: finantarea unui utilaj, combinarea programelor aws, riscul de Projektstart si termene, fezabilitatea unui imprumut privat, necesarul de capital de lucru, sau lista programelor relevante.',
    }
  }

  const answer = rule.run(ctx)
  if (answer.usesUnverifiedData && !answer.unanswered) {
    answer.body = [...answer.body, NEVERIFICAT_NOTE]
  }
  return answer
}
