/**
 * Ponto explicito de adaptacao para quem precisar copiar este modulo e
 * conectar um dominio de negocio real aos DTOs do eSocial.
 *
 * O modulo standalone atual nao depende deste contrato diretamente para manter
 * baixo acoplamento, mas a estrutura-base o expoe como guidance de extensao.
 */
export interface PayloadMapper<TSource, TTarget> {
  map(source: TSource): Promise<TTarget> | TTarget;
}
