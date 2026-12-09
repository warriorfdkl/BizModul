import { Building2, ClipboardList, QrCode } from "lucide-react";

const stages = {
  owner: { title: "Ваш бизнес.\nВаш кабинет.", text: "Соберите команду и учёт посещений в своём рабочем пространстве.", icon: Building2 },
  company: { title: "Начните\nс компании.", text: "У каждой компании свой QR-код, список сотрудников и журнал.", icon: ClipboardList },
  employee: { title: "Отмечайтесь\nв одно нажатие.", text: "После входа появится текущий статус и кнопка отметки.", icon: QrCode },
};

export function AuthFrame({ stage, children }: { stage: keyof typeof stages; children: React.ReactNode }) {
  const { title, text, icon: Icon } = stages[stage];

  return (
    <main className="bm-access">
      <div className="bm-access-card">{children}</div>
      <aside className="bm-access-side">
        <div className="bm-access-orbit" aria-hidden="true"><div><Icon /></div></div>
        <div className="bm-access-story"><strong>{title}</strong><p>{text}</p></div>
      </aside>
    </main>
  );
}
