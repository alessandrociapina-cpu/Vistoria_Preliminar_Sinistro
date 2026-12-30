import { describe, it, expect } from 'vitest';
import { mascaraDoc, mascaraTel, nomeArquivo, novaVistoria, validar, importarV1, conferirAssinaturaDeclarante, resumo, conteudoDeclarante, tituloRelatorio, idadeTexto, mascaraMetros, soleiraTexto, hidratar } from '../../src/model';
import { antigasEnviadas } from '../../src/store';
import { vistoriaExemplo } from './fixture';

describe('máscaras', () => {
  it('CPF só quando são 11 dígitos', () => {
    expect(mascaraDoc('12345678900')).toBe('123.456.789-00');
    expect(mascaraDoc('287.484.198.69')).toBe('287.484.198-69');
    expect(mascaraDoc('12.345.678-X')).toBe('12.345.678-X');
    expect(mascaraDoc('1234567')).toBe('1234567');
  });
  it('telefone fixo e celular', () => {
    expect(mascaraTel('12991025123')).toBe('(12) 99102-5123');
    expect(mascaraTel('1239001234')).toBe('(12) 3900-1234');
    expect(mascaraTel('+55 12 99102-5123')).toBe('(12) 99102-5123');
    expect(mascaraTel('ramal 22')).toBe('ramal 22');
  });
});

describe('nome do arquivo', () => {
  it('segue o padrão e só usa caracteres seguros', () => {
    const v = novaVistoria();
    Object.assign(v.f, { os: '2637881286', end: 'Rua das Chácaras', num: '351' });
    expect(nomeArquivo(v, false)).toBe('Vistoria Preliminar OS 2637881286 - Rua das Chacaras 351.pdf');
    expect(nomeArquivo(v, true)).toBe('Vistoria Preliminar OS 2637881286 - Rua das Chacaras 351 - interno.pdf');
    v.f.end = 'Av. São João / Nº 5 – "fundos"';
    expect(nomeArquivo(v, false)).toMatch(/^[A-Za-z0-9 ._-]+$/);
  });
});

describe('validação', () => {
  it('bloqueia sem OS, data, declarante, endereço e assinatura do vistoriador', () => {
    const v = novaVistoria(); v.f.dtv = '';
    const p = validar(v);
    expect(p.bloqueios).toHaveLength(5);
  });
  it('exemplo completo não bloqueia', () => {
    expect(validar(vistoriaExemplo()).bloqueios).toEqual([]);
  });
  it('alerta e-mail inválido e falta de assinatura do declarante', () => {
    const v = vistoriaExemplo(); v.f.demail = 'maria@'; delete v.sig.sd;
    const a = validar(v).alertas.join(' ');
    expect(a).toMatch(/e-mail/); expect(a).toMatch(/não assinou/i);
  });
});

describe('assinatura do declarante', () => {
  it('fica inválida quando um dado visível muda, mas não com notas internas', () => {
    const v = vistoriaExemplo();
    v.f.iobs = 'outra nota interna';
    expect(conferirAssinaturaDeclarante(v)).toBe(false);
    v.f.relato += ' (complemento)';
    expect(conferirAssinaturaDeclarante(v)).toBe(true);
    expect(v.sdInvalida).toBe(true);
    expect(resumo(conteudoDeclarante(v))).not.toBe(v.sig.sd!.hash);
  });
});

describe('compartilhamento', () => {
  it('monta o título com OS e endereço', () => {
    expect(tituloRelatorio(vistoriaExemplo())).toBe('Relatório de Vistoria Preliminar – OS 2637881286 – Rua das Chácaras, 351');
  });
});

describe('importação da v1', () => {
  it('converte campos, listas, danos, fotos e assinaturas', () => {
    const v1 = {
      f: { os: '123', vist: 'Eng. Fulano – CREA 1-SP', dnome: 'Ana', nat: [true, false, false, false, false, true], chk: ['Sim', '', 'Não'], nout: 'Falta de água', orInc: true, nass: false },
      danos: [{ cat: 'Edificação', loc: 'Sala', des: 'Trinca', qtd: '', sit: 'Constatado' }],
      fotos: [{ src: 'data:image/jpeg;base64,AAAA', w: 10, h: 10, leg: 'x' }],
      sig: { sv: 'data:image/jpeg;base64,BBBB' },
      edited: {},
    };
    const { v, fotos } = importarV1(v1);
    expect(v.f.os).toBe('123');
    expect(v.vist).toEqual({ nome: 'Eng. Fulano', registro: 'CREA 1-SP', unidade: 'Sabesp – OVMS' });
    expect(v.nat).toEqual(['Retorno / refluxo de esgoto', 'Outra']);
    expect(v.chk['Caixa de inspeção existente e acessível']).toBe('Sim');
    expect(v.chk['Dispositivo antirrefluxo (válvula de retenção) instalado']).toBe('Não');
    expect(v.danos).toHaveLength(1);
    expect(fotos[0].dataUrl).toContain('AAAA');
    expect(v.sig.sv?.img).toContain('BBBB');
  });
  it('recusa arquivo estranho', () => {
    expect(() => importarV1({ x: 1 })).toThrow();
  });
});

describe('lembrete LGPD', () => {
  it('lista enviadas há mais de N dias', () => {
    const a = vistoriaExemplo(); a.status = 'enviada'; a.enviadaEm = new Date(Date.now() - 40 * 864e5).toISOString();
    const b = vistoriaExemplo(); b.status = 'enviada'; b.enviadaEm = new Date().toISOString();
    const c = vistoriaExemplo();
    expect(antigasEnviadas([a, b, c], 30)).toEqual([a]);
  });
});

describe('soleira', () => {
  it('normaliza a medida em metros', () => {
    expect(mascaraMetros('0.35')).toBe('0,35');
    expect(mascaraMetros(' 1,2 m')).toBe('1,2');
    expect(mascaraMetros('.5')).toBe('0,5');
    expect(mascaraMetros('40')).toBe('40');
  });
  it('mostra o desnível só para soleira acima ou abaixo da via', () => {
    const v = vistoriaExemplo();
    expect(soleiraTexto(v.f)).toBe('Abaixo do nível da via (soleira negativa) – desnível de 0,35 m');
    v.f.sol = 'Acima do nível da via'; v.f.solm = '0,2';
    expect(soleiraTexto(v.f)).toBe('Acima do nível da via (soleira positiva) – desnível de 0,2 m');
    v.f.sol = 'No nível da via';
    expect(soleiraTexto(v.f)).toBe('No nível da via');
  });
  it('alerta quando falta o desnível', () => {
    const v = vistoriaExemplo(); v.f.solm = '';
    expect(validar(v).alertas.join(' ')).toMatch(/desnível da soleira/);
  });
  it('rascunho antigo, sem o campo, ganha o padrão e mantém a assinatura válida', () => {
    const v = vistoriaExemplo(); v.f.solm = ''; v.f.idade = ''; v.f.cons = '';
    const { solm: _s, idade: _i, cons: _c, ...f } = v.f;
    const antigo = { ...v, f: f as typeof v.f };
    antigo.sig.sd!.hash = resumo(conteudoDeclarante(antigo));
    const hid = hidratar(structuredClone(antigo));
    expect(hid.f.solm).toBe('');
    expect(hid.f.idade).toBe('');
    expect(hid.f.cons).toBe('');
    expect(conferirAssinaturaDeclarante(hid)).toBe(false);
  });
});

describe('idade do imóvel', () => {
  it('sai como texto aproximado', () => {
    expect(idadeTexto('25')).toBe('aproximadamente 25 anos');
    expect(idadeTexto('1')).toBe('aproximadamente 1 ano');
    expect(idadeTexto('0')).toBe('menos de 1 ano');
    expect(idadeTexto('')).toBe('');
  });
});
