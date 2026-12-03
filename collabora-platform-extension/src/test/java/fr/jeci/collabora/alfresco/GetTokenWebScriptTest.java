// SPDX-FileCopyrightText: 2026 Jeci SARL - https://jeci.fr
//
// SPDX-License-Identifier: MPL-2.0

package fr.jeci.collabora.alfresco;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.io.IOException;
import java.time.Instant;
import java.util.Map;

import org.alfresco.service.cmr.repository.NodeRef;
import org.junit.Before;
import org.junit.Test;
import org.springframework.extensions.webscripts.Status;
import org.springframework.extensions.webscripts.WebScriptRequest;

public class GetTokenWebScriptTest {
	private static final String NODE_REF = "workspace://SpacesStore/aaaaaaaa-0000-0000-0000-000000000001";

	private final NodeRef nodeRef = new NodeRef(NODE_REF);
	private CollaboraOnlineService collaboraOnlineService;
	private GetTokenWebScript webScript;

	@Before
	public void setUp() throws IOException {
		collaboraOnlineService = mock(CollaboraOnlineService.class);
		when(collaboraOnlineService.isLockedForEdit(nodeRef)).thenReturn(true);
		when(collaboraOnlineService.createAccessToken(nodeRef)).thenReturn(new WOPIAccessTokenInfo("token", Instant.now(),
				Instant.now()
						.plusSeconds(60), "file-id", "alice"));
		when(collaboraOnlineService.getWopiSrcURL(any(NodeRef.class), any(String.class))).thenReturn("https://wopi/");

		webScript = new GetTokenWebScript();
		webScript.setCollaboraOnlineService(collaboraOnlineService);
	}

	private WebScriptRequest request(String action) {
		WebScriptRequest req = mock(WebScriptRequest.class);
		when(req.getParameter("nodeRef")).thenReturn(NODE_REF);
		when(req.getParameter("action")).thenReturn(action);
		return req;
	}

	@Test
	public void testEditOnLockedNode_answersConflictWithoutToken() {
		Status status = new Status();

		Map<String, Object> model = webScript.executeImpl(request("edit"), status, null);

		assertEquals(Status.STATUS_CONFLICT, status.getCode());
		assertTrue(status.getRedirect());
		assertTrue(model.isEmpty());
		verify(collaboraOnlineService, never()).createAccessToken(nodeRef);
	}

	@Test
	public void testViewOnLockedNode_givesToken() {
		Status status = new Status();

		Map<String, Object> model = webScript.executeImpl(request("view"), status, null);

		assertFalse(status.getRedirect());
		assertEquals("token", model.get("access_token"));
		verify(collaboraOnlineService, never()).isLockedForEdit(nodeRef);
	}

	@Test
	public void testEditOnEditableNode_givesToken() {
		when(collaboraOnlineService.isLockedForEdit(nodeRef)).thenReturn(false);
		Status status = new Status();

		Map<String, Object> model = webScript.executeImpl(request("edit"), status, null);

		assertFalse(status.getRedirect());
		assertEquals("token", model.get("access_token"));
	}
}
