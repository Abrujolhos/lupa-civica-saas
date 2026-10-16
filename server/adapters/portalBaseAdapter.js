/**
 * Adaptador de Ingestão de Contratos Públicos - Portal BASE (Portugal)
 * Suporta expansão modular para provedores internacionais (EU TED / Espanha / Brasil).
 */

export function getMockPortalBaseContracts() {
  const currentDate = new Date();
  
  return [
    {
      id: "CONT-2026-001",
      objecto: "Prestação de Serviços de Consultoria de Sistemas de Informação",
      adjudicante: "Câmara Municipal de Lisboa",
      nifAdjudicante: "500000001",
      adjudicatario: "TechSolutions Portugal Lda",
      nifAdjudicatario: "509123456",
      valorEuro: 19850.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-15",
      dataConstituicaoEmpresa: "2026-01-20", // Criada 26 dias antes! (Red Flag: Recência)
      cpv: "72000000-5 - Serviços de IT",
      distrito: "Lisboa"
    },
    {
      id: "CONT-2026-002",
      objecto: "Manutenção de Espaços Verdes e Infraestruturas Urbanas",
      adjudicante: "Câmara Municipal de Lisboa",
      nifAdjudicante: "500000001",
      adjudicatario: "TechSolutions Portugal Lda",
      nifAdjudicatario: "509123456",
      valorEuro: 19900.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-28", // Fracionamento! (Red Flag: 2º contrato de 19.900€ em 13 dias)
      dataConstituicaoEmpresa: "2026-01-20",
      cpv: "77310000-6 - Serviços de Jardinagem",
      distrito: "Lisboa"
    },
    {
      id: "CONT-2026-003",
      objecto: "Aquisição de Licenças de Software de Gestão Documental",
      adjudicante: "Câmara Municipal do Porto",
      nifAdjudicante: "500000002",
      adjudicatario: "NorteData Inovação S.A.",
      nifAdjudicatario: "508654321",
      valorEuro: 145000.00,
      tipoProcedimento: "Concurso Público",
      dataCelebracao: "2026-01-10",
      dataConstituicaoEmpresa: "2018-05-12",
      cpv: "48000000-8 - Pacotes de Software",
      distrito: "Porto"
    },
    {
      id: "CONT-2026-004",
      objecto: "Fornecimento de Material de Escritório e Consumíveis",
      adjudicante: "Câmara Municipal de Sintra",
      nifAdjudicante: "500000003",
      adjudicatario: "Papelaria & Serviços Sintra Unipessoal",
      nifAdjudicatario: "510987654",
      valorEuro: 19750.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-03-01",
      dataConstituicaoEmpresa: "2026-02-10", // Criada 19 dias antes! (Red Flag)
      cpv: "30192000-1 - Material de Escritório",
      distrito: "Lisboa"
    },
    {
      id: "CONT-2026-005",
      objecto: "Estudo de Modelação de Tráfego e Mobilidade Urbana",
      adjudicante: "Câmara Municipal de Sintra",
      nifAdjudicante: "500000003",
      adjudicatario: "Papelaria & Serviços Sintra Unipessoal",
      nifAdjudicatario: "510987654",
      valorEuro: 19950.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-03-05", // Fracionamento no limite dos 20k€
      dataConstituicaoEmpresa: "2026-02-10",
      cpv: "71311200-2 - Serviços de Engenharia de Tráfego",
      distrito: "Lisboa"
    },
    {
      id: "CONT-2026-006",
      objecto: "Obras de Reabilitação da Escola Secundária Municipal",
      adjudicante: "Câmara Municipal de Cascais",
      nifAdjudicante: "500000004",
      adjudicatario: "Construções & Obras do Atlântico S.A.",
      nifAdjudicatario: "501234999",
      valorEuro: 480000.00,
      tipoProcedimento: "Concurso Público",
      dataCelebracao: "2025-11-20",
      dataConstituicaoEmpresa: "2012-04-05",
      cpv: "45214200-2 - Construção de Escolas",
      distrito: "Lisboa"
    },
    {
      id: "CONT-2026-007",
      objecto: "Organização de Evento Cultural e Festival de Verão",
      adjudicante: "Câmara Municipal de Cascais",
      nifAdjudicante: "500000004",
      adjudicatario: "Eventos & Espetáculos Glow Lda",
      nifAdjudicatario: "512444333",
      valorEuro: 19990.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-18",
      dataConstituicaoEmpresa: "2026-01-25", // Empresa com 24 dias de vida
      cpv: "79952000-2 - Serviços de Eventos",
      distrito: "Lisboa"
    }
  ];
}
