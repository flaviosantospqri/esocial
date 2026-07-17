import { useEffect, useMemo, useState } from 'react';

interface XmlModalProps {
  open: boolean;
  xml?: string;
  signedXml?: string;
  returnXml?: string;
  onClose: () => void;
}

type XmlTabId = 'xml' | 'signed' | 'response';

function downloadText(content: string, filename: string) {
  const blob = new Blob([content], { type: 'text/xml;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function XmlModal({
  open,
  xml,
  signedXml,
  returnXml,
  onClose,
}: XmlModalProps) {
  const tabs = useMemo(() => {
    return [
      xml ? { id: 'xml' as XmlTabId, label: 'XML gerado', content: xml, filename: 'esocial-event.xml' } : null,
      signedXml ? { id: 'signed' as XmlTabId, label: 'XML assinado', content: signedXml, filename: 'esocial-signed.xml' } : null,
      returnXml ? { id: 'response' as XmlTabId, label: 'Retorno', content: returnXml, filename: 'esocial-response.xml' } : null,
    ].filter((tab): tab is { id: XmlTabId; label: string; content: string; filename: string } => Boolean(tab));
  }, [returnXml, signedXml, xml]);
  const [activeTab, setActiveTab] = useState<XmlTabId>('xml');

  useEffect(() => {
    if (!open) {
      return;
    }

    setActiveTab(tabs[0]?.id ?? 'xml');
  }, [open, tabs]);

  if (!open) {
    return null;
  }

  const currentTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];

  return (
    <div className="modal-backdrop">
      <div className="modal">
        <div className="drawer-header">
          <h2>Visualizar XML</h2>
          <button type="button" className="icon-button" onClick={onClose}>
            x
          </button>
        </div>
        <div className="modal-toolbar">
          <button
            type="button"
            className="outline-button"
            onClick={() => downloadText(currentTab?.content ?? '', currentTab?.filename ?? 'esocial-content.xml')}
            disabled={!currentTab}
          >
            Baixar aba ativa
          </button>
        </div>
        <div className="xml-tabs" role="tablist" aria-label="Formatos de XML">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              className={`xml-tab ${activeTab === tab.id ? 'active' : ''}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <div className="xml-panel">
          <pre className="code-block xml-code-block">{currentTab?.content ?? 'Nenhum conteudo disponivel.'}</pre>
        </div>
      </div>
    </div>
  );
}
