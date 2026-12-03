<#--
SPDX-FileCopyrightText: 2025 Jeci SARL - https://jeci.fr

SPDX-License-Identifier: MPL-2.0
-->

<@markup id="css" >
<#-- CSS Dependencies -->
    <@link rel="stylesheet" type="text/css" href="dk/magenta/lool/libreoffice-online-edit.css" group="collabora"/>
</@>

<@markup id="js">
<#-- JavaScript Dependencies -->
    <@script type="text/javascript" src="dk/magenta/lool/libreoffice-online-edit.js" group="collabora"/>
</@>

<@markup id="widgets">
    <@createWidgets group="collabora"/>
</@>

<@markup id="html">
    <@uniqueIdDiv>
        <#if locked??>
            <div>${msg("collabora-online-edit.locked")?html}</div>
        <#else>
            <div id="collabora-online"></div>
        </#if>
    </@>
</@>
