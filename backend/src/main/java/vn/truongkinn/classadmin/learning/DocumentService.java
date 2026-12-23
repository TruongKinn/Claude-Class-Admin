package vn.truongkinn.classadmin.learning;

import java.util.Comparator;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.truongkinn.classadmin.common.ApiException;
import vn.truongkinn.classadmin.domain.Document;
import vn.truongkinn.classadmin.domain.Role;
import vn.truongkinn.classadmin.repo.DocumentRepository;
import vn.truongkinn.classadmin.security.CurrentUser;

@Service
public class DocumentService {
  public record DocumentView(UUID id, String name, boolean shared) {}

  private final DocumentRepository documents;
  private final CurrentUser me;

  public DocumentService(DocumentRepository documents, CurrentUser me) {
    this.documents = documents;
    this.me = me;
  }

  @Transactional(readOnly = true)
  public List<DocumentView> list() {
    boolean all = me.role() == Role.OWNER || me.role() == Role.TEACHER;
    return documents.findByTenantId(me.tenantId()).stream()
        .filter(d -> all || d.isShared())
        .sorted(Comparator.comparing(Document::getName))
        .map(DocumentService::view)
        .toList();
  }

  @Transactional
  public DocumentView create(String name) {
    Document d = new Document();
    d.setTenantId(me.tenantId());
    d.setName(name.strip());
    documents.save(d);
    return view(d);
  }

  @Transactional
  public DocumentView toggle(UUID id) {
    Document d =
        documents.findByIdAndTenantId(id, me.tenantId()).orElseThrow(ApiException::notFound);
    d.setShared(!d.isShared());
    return view(d);
  }

  private static DocumentView view(Document d) {
    return new DocumentView(d.getId(), d.getName(), d.isShared());
  }
}
