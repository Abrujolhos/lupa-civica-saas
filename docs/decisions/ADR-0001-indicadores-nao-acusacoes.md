# ADR-0001: Indicadores de risco, não acusações

- Estado: aceite
- Data: 2026-12-01

## Contexto

O Lupa Cívica analisa contratos de entidades públicas e empresas identificáveis. Um alerta mal formulado pode ser lido como acusação, prejudicar quem não fez nada de errado e expor utilizadores e mantenedores a litígios.

## Decisão

1. Cada alerta corresponde a um critério objetivo e reproduzível, com o valor observado e o limiar usado na descrição.
2. A pontuação é uma soma transparente de pesos configuráveis, que qualquer pessoa pode recalcular.
3. A interface, a documentação e os textos gerados por IA nunca afirmam ilegalidade, corrupção ou culpa. Falam em "padrões que merecem verificação".
4. Os dados de demonstração usam apenas entidades fictícias.
5. Fora de âmbito: dados sobre pessoas singulares que não constem dos registos públicos de contratação.

## Consequências

- Novas regras precisam de testes, de documentação do critério e de exemplos de falsos positivos conhecidos.
- A página pública de metodologia (planeada) explica cada regra e o seu contexto legal.
