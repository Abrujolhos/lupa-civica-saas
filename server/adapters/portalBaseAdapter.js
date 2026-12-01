/**
 * Dados de DEMONSTRAÇÃO (fictícios) no formato normalizado do Portal BASE.
 * Entidades, NIFs e valores são inventados. Para dados reais use o importador
 * (server/adapters/baseOpenDataImporter.js).
 * Suporta expansão modular para provedores internacionais (EU TED / Espanha / Brasil).
 */

export function getMockPortalBaseContracts() {
  const currentDate = new Date();
  
  return [
    {
      id: "CONT-2026-001",
      objecto: "Prestação de Serviços de Consultoria de Sistemas de Informação",
      adjudicante: "Município de Vale Exemplo (fictício)",
      nifAdjudicante: "500000001",
      adjudicatario: "Tecnologia Exemplo Lda (fictícia)",
      nifAdjudicatario: "509123456",
      valorEuro: 19850.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-15",
      dataConstituicaoEmpresa: "2026-01-20", // Criada 26 dias antes! (Red Flag: Recência)
      cpv: "72000000-5 - Serviços de IT",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-002",
      objecto: "Manutenção de Espaços Verdes e Infraestruturas Urbanas",
      adjudicante: "Município de Vale Exemplo (fictício)",
      nifAdjudicante: "500000001",
      adjudicatario: "Tecnologia Exemplo Lda (fictícia)",
      nifAdjudicatario: "509123456",
      valorEuro: 19900.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-28", // Fracionamento! (Red Flag: 2º contrato de 19.900€ em 13 dias)
      dataConstituicaoEmpresa: "2026-01-20",
      cpv: "77310000-6 - Serviços de Jardinagem",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-003",
      objecto: "Aquisição de Licenças de Software de Gestão Documental",
      adjudicante: "Município de Norte Exemplo (fictício)",
      nifAdjudicante: "500000002",
      adjudicatario: "Dados Exemplo S.A. (fictícia)",
      nifAdjudicatario: "508654321",
      valorEuro: 145000.00,
      tipoProcedimento: "Concurso Público",
      dataCelebracao: "2026-01-10",
      dataConstituicaoEmpresa: "2018-05-12",
      cpv: "48000000-8 - Pacotes de Software",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-004",
      objecto: "Fornecimento de Material de Escritório e Consumíveis",
      adjudicante: "Município de Serra Exemplo (fictício)",
      nifAdjudicante: "500000003",
      adjudicatario: "Papelaria Exemplo Unipessoal (fictícia)",
      nifAdjudicatario: "510987654",
      valorEuro: 19750.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-03-01",
      dataConstituicaoEmpresa: "2026-02-10", // Criada 19 dias antes! (Red Flag)
      cpv: "30192000-1 - Material de Escritório",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-005",
      objecto: "Estudo de Modelação de Tráfego e Mobilidade Urbana",
      adjudicante: "Município de Serra Exemplo (fictício)",
      nifAdjudicante: "500000003",
      adjudicatario: "Papelaria Exemplo Unipessoal (fictícia)",
      nifAdjudicatario: "510987654",
      valorEuro: 19950.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-03-05", // Fracionamento no limite dos 20k€
      dataConstituicaoEmpresa: "2026-02-10",
      cpv: "71311200-2 - Serviços de Engenharia de Tráfego",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-006",
      objecto: "Obras de Reabilitação da Escola Secundária Municipal",
      adjudicante: "Município de Costa Exemplo (fictício)",
      nifAdjudicante: "500000004",
      adjudicatario: "Construções Exemplo S.A. (fictícia)",
      nifAdjudicatario: "501234999",
      valorEuro: 480000.00,
      tipoProcedimento: "Concurso Público",
      dataCelebracao: "2025-11-20",
      dataConstituicaoEmpresa: "2012-04-05",
      cpv: "45214200-2 - Construção de Escolas",
      distrito: "Exemplo"
    },
    {
      id: "CONT-2026-007",
      objecto: "Organização de Evento Cultural e Festival de Verão",
      adjudicante: "Município de Costa Exemplo (fictício)",
      nifAdjudicante: "500000004",
      adjudicatario: "Eventos Exemplo Lda (fictícia)",
      nifAdjudicatario: "512444333",
      valorEuro: 19990.00,
      tipoProcedimento: "Ajuste Direto",
      dataCelebracao: "2026-02-18",
      dataConstituicaoEmpresa: "2026-01-25", // Empresa com 24 dias de vida
      cpv: "79952000-2 - Serviços de Eventos",
      distrito: "Exemplo"
    }
  ];
}
