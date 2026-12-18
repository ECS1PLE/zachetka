export function ParticipantForm({ onEnter }) {
  function submit(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    onEnter({
      name: fields.get('name').trim(),
      group: fields.get('group').trim(),
    });
  }

  return (
    <section className="board entry-board" aria-labelledby="entry-title">
      <form className="setup-form participant-form" onSubmit={submit}>
        <h2 id="entry-title">Вход в тренажёр</h2>
        <label htmlFor="participant-name">Фамилия и имя</label>
        <input id="participant-name" name="name" autoComplete="name" placeholder="Например, Иванов Иван" required pattern={'.*\\S.*'} />
        <label htmlFor="participant-group">Группа</label>
        <input id="participant-group" name="group" placeholder="Например, ИС-21" required pattern={'.*\\S.*'} />
        <button className="primary arrow-button" type="submit">Войти <span aria-hidden="true">→</span></button>
      </form>
    </section>
  );
}
