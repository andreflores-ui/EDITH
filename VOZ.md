# Voz do JARVIS

Abra a prévia por HTTPS em um navegador atualizado, toque no menu e escolha **Testar voz**. A primeira execução baixa a voz [Faber](https://huggingface.co/rhasspy/piper-voices/tree/main/pt/pt_BR/faber/medium) e os componentes de síntese. Use Wi-Fi. O navegador pode guardar o modelo para as próximas sessões.

A síntese usa Piper no aparelho, sem conta ou chave. A disponibilidade do reconhecimento pelo microfone depende do navegador e pode envolver o serviço de reconhecimento do sistema. Se a síntese falhar, o JARVIS procura uma voz masculina brasileira instalada, excluindo as identificadas como Google. Se não encontrar, mantém a resposta em texto.

Dependências do navegador: @mintplex-labs/piper-tts-web 1.0.3, ONNX Runtime Web 1.18.0, WebAssembly e Web Audio.
