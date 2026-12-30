# TecCerrado

Site da TecCerrado, assistência técnica de computadores em Luziânia (GO) da qual sou cofundador.

**No ar:** https://teccerrado.com.br

> **About in English.** One-page website for TecCerrado, a computer repair business I co-founded in Luziânia, Brazil. Plain HTML, CSS and JavaScript with no framework or build step, animated with GSAP and hosted on GitHub Pages. Every service card opens WhatsApp with the quote request already written, and the page still works if the animation library fails to load.

<p align="center">
  <img src="docs/prints/computador.webp" alt="Topo do site no computador: um tamanduá laranja caçando um bug em pixel art, com o título Seu computador com bug? A gente caça" width="72%">
  &nbsp;
  <img src="docs/prints/celular.webp" alt="O mesmo topo no celular, com os botões de WhatsApp e serviços" width="21%">
</p>

## O problema

Uma assistência técnica de cidade do interior disputa atenção com outras muito parecidas. O site precisava ter cara própria e levar a pessoa ao WhatsApp, que é onde o atendimento acontece.

A resposta foi um tamanduá, bicho do Cerrado, caçando bug. Dele saíram a paleta, as ilustrações e o texto do site.

## O que o site faz

- **Serviços em carrossel:** cada card abre o WhatsApp com o pedido de orçamento pronto.
- **Como funciona:** três passos contados por uma conversa de WhatsApp animada dentro de um celular.
- **Sites que já fizemos:** prints reais dos projetos publicados.
- **Caça aos bugs:** bugs em pixel art atravessam a tela e somam no placar quando alguém toca neles. O placar fica só no navegador da pessoa.

## Stack

| Tecnologia | Por que |
| --- | --- |
| HTML, CSS e JavaScript | É uma página só. Sem framework, não há build nem dependência para manter |
| GSAP e ScrollTrigger | Abertura animada, carrossel e seções ligadas à rolagem |
| GitHub Pages | Publica a cada push na `main`, sem custo de hospedagem |
| Python e Pillow | Script que gera as versões otimizadas do logo |

## Decisões técnicas

- **A animação é um extra.** O GSAP vem de um CDN. Se ele falhar, o conteúdo aparece e o site continua funcionando.
- **CDN com verificação.** Os scripts externos usam `integrity`, então o navegador recusa um arquivo adulterado.
- **Menos movimento.** Com essa opção ligada no aparelho, o carrossel vira lista, os três passos aparecem juntos e a caça aos bugs é desligada.
- **Fontes no próprio site.** A do título é pré-carregada, para o texto não pular.
- **Contraste.** O verde da marca só aparece em texto grande. Em texto pequeno entra um tom mais fechado, que atende ao nível AA.
- **Busca local.** Dados estruturados da empresa e das perguntas frequentes, sitemap e robots.

## Rodar localmente

```bash
python3 -m http.server 8000
```

Depois abra http://localhost:8000. O projeto não usa variáveis de ambiente.

Como trocar contato, textos, imagens e domínio está no [manual de manutenção](docs/MANUTENCAO.md).

## Estrutura

```
index.html           página inteira
css/style.css        estilos, pensados primeiro para o celular
js/main.js           contato, menu e caça aos bugs
js/animacoes.js      animações, carrossel e passos
assets/              logos, fontes, imagens e prints dos projetos
scripts/             geração das imagens otimizadas
docs/                manual e imagens deste README
```

## Créditos

- Visual inspirado no template Fuelplate, de Kedhareswer Naidu (licença MIT).
- Fontes Instrument Serif e Inter (licença OFL).

## Autor

Pedro Augusto Gomes Peres · [github.com/ppedrogomes18](https://github.com/ppedrogomes18) · [LinkedIn](https://www.linkedin.com/in/pedroaugustoperes)

## Direitos

O código está publicado como portfólio. O nome, o logo, o mascote e os textos pertencem à TecCerrado.
