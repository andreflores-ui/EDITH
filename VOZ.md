# Voz do JARVIS

Abra a prévia por HTTPS em um navegador atualizado, toque no menu e escolha **Testar voz**. A primeira execução baixa a voz [Faber](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium) e os componentes de síntese. Use Wi-Fi. O navegador pode guardar o modelo para as próximas sessões.

O modo Automático prioriza vozes masculinas brasileiras naturais de alta qualidade instaladas no dispositivo, sem Google. Caso contrário, usa Piper no aparelho, sem conta ou chave. Se preferir, escolha Faber nas configurações. Os trechos de fala são preparados antes de tocar e as pausas artificiais são reduzidas. A qualidade e velocidade dependem do aparelho. A disponibilidade do reconhecimento pelo microfone depende do navegador e pode envolver o serviço de reconhecimento do sistema. Se a síntese falhar, o JARVIS procura uma voz masculina brasileira instalada, excluindo as identificadas como Google. Se não encontrar, mantém a resposta em texto.

Dependências do navegador: @mintplex-labs/piper-tts-web 1.0.3, ONNX Runtime Web 1.18.0, WebAssembly e Web Audio.

O núcleo da Central de Operações acompanha a intensidade do áudio gerado localmente via Web Audio. Em vozes nativas, reage a eventos de palavras quando disponíveis; na escuta, reage aos eventos de reconhecimento, sem pedir uma segunda captura de microfone. Os anéis giram com animações CSS independentes e o áudio modifica somente a escala e a luminosidade do núcleo. Em repouso não há redesenho do canvas nem medição de áudio. O navegador respeita a preferência por movimento reduzido. O acesso é exclusivamente pelo código digitado; o microfone permanece disponível após entrar.
